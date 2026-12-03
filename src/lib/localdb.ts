/**
 * 本地版数据层：用 localStorage 模拟 Supabase 客户端。
 *
 * 只实现项目 hooks 实际用到的那一小撮 API：
 *   from(table).select/insert/update/delete + eq/gte/lte/is/order/limit/single/maybeSingle
 *   auth.getSession / onAuthStateChange / signOut 等（固定返回一个本地用户，永远"已登录"）
 *
 * 数据的"真相源"是本地服务（spa_server.py）的 db.json：
 *   - 启动时 initServerSync() 从服务拉全量；每次写操作把改动的行推给服务；
 *   - 每 3 秒问一次版本号，别处（Claude CLI 的 miniwin 命令、另一个窗口）改过就重新拉，
 *     并派发 DB_CHANGED_EVENT，hooks 监听它来刷新界面。
 * localStorage 只当缓存：服务连不上时（vite dev / 单元测试）退回纯本地模式。
 */

export const STORAGE_KEY = 'miniwin_db_v1';

// 固定的本地用户：所有行的 user_id 都是它，hooks 里的 .eq('user_id', user.id) 才能匹配
export const LOCAL_USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'local@miniwin.app',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00.000Z',
};

const LOCAL_SESSION = {
  access_token: 'local',
  refresh_token: 'local',
  token_type: 'bearer',
  expires_in: 315360000,
  expires_at: 4102444800,
  user: LOCAL_USER,
};

type Row = Record<string, unknown>;
type Db = Record<string, Row[]>;

const TABLES = [
  'profiles',
  'player_stats',
  'tasks',
  'subtasks',
  'pomodoro_sessions',
  'daily_stats',
  'task_timer_sessions',
] as const;

// 各表列默认值，对应 supabase/migrations 里的 DEFAULT
const DEFAULTS: Record<string, () => Row> = {
  profiles: () => ({ display_name: null, avatar_url: null, created_at: now(), updated_at: now() }),
  player_stats: () => ({
    points: 0,
    level: 1,
    streak: 0,
    max_streak: 0,
    last_active_date: null,
    total_tasks_completed: 0,
    total_subtasks_completed: 0,
    achievements: [],
    created_at: now(),
    updated_at: now(),
  }),
  tasks: () => ({
    completed: false,
    expanded: true,
    completed_at: null,
    total_time_seconds: 0,
    conclusion: null,
    conclusion_read: false,
    created_at: now(),
    updated_at: now(),
  }),
  subtasks: () => ({ completed: false, completed_at: null, conclusion: null, created_at: now() }),
  pomodoro_sessions: () => ({
    started_at: now(),
    completed_at: null,
    duration_minutes: 25,
    is_completed: false,
    created_at: now(),
  }),
  daily_stats: () => ({
    tasks_completed: 0,
    subtasks_completed: 0,
    pomodoros_completed: 0,
    focus_minutes: 0,
    created_at: now(),
  }),
  task_timer_sessions: () => ({
    subtask_id: null,
    started_at: now(),
    paused_at: null,
    total_seconds: 0,
    is_active: false,
    created_at: now(),
  }),
};

// 有 updated_at 列的表，update 时自动刷新
const HAS_UPDATED_AT = new Set(['profiles', 'player_stats', 'tasks']);

function now() {
  return new Date().toISOString();
}

function uuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // 极老环境兜底
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function makeError(message: string, code = 'LOCAL') {
  return { message, code, details: '', hint: '' };
}

// ---------- 存储 ----------

function emptyDb(): Db {
  const db: Db = {};
  for (const t of TABLES) db[t] = [];
  return db;
}

function loadDb(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Db;
    const db = emptyDb();
    for (const t of TABLES) {
      if (Array.isArray(parsed[t])) db[t] = parsed[t];
    }
    return db;
  } catch (e) {
    console.error('[localdb] 读取本地数据失败，使用空库:', e);
    return emptyDb();
  }
}

function saveDb(db: Db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.error('[localdb] 写入 localStorage 失败:', e);
  }
}

// 云端有个触发器：注册时自动建 profiles + player_stats 行。本地等价：首次加载时种下
function ensureSeed(db: Db) {
  let changed = false;
  for (const t of ['player_stats', 'profiles'] as const) {
    if (!db[t].some((r) => r.user_id === LOCAL_USER.id)) {
      const row = { id: uuid(), user_id: LOCAL_USER.id, ...DEFAULTS[t]() };
      db[t].push(row);
      pushOps(db, [{ table: t, upsert: [row] }]);
      changed = true;
    }
  }
  if (changed) saveDb(db);
}

// ---------- 与本地服务同步 ----------

export const DB_CHANGED_EVENT = 'miniwin-db-changed';
// 标记"这个浏览器里的旧 localStorage 数据已经搬到服务上了"
const MIGRATED_KEY = 'miniwin_server_migrated_v1';
const POLL_MS = 3000;
// 一个用户只该有一行的表：迁移时服务上已有就不再上传，避免 single() 查出两行
const ONE_ROW_PER_USER = new Set(['profiles', 'player_stats']);

type Op = { table: string; upsert?: Row[]; delete?: string[] };

let syncedDb: Db | null = null; // 接上服务的那个内存库；null = 纯本地模式
let knownRev = 0; // 内存库对应的服务版本号
let pending = 0; // 排队中还没发完的写操作数
let chain: Promise<void> = Promise.resolve(); // 保证请求按顺序一个个发

async function api(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

// 用服务返回的全量替换内存库（原地替换，QueryBuilder 手里的引用不变）
async function pull(db: Db, notify: boolean) {
  const remote = (await api('/api/db')) as { rev: number; db: Db };
  if (pending > 0) {
    // 拉的过程中本地又写了东西：这次结果已经过期，丢掉，等那些写操作发完再拉
    knownRev = -1;
    return;
  }
  for (const t of TABLES) db[t] = Array.isArray(remote.db?.[t]) ? remote.db[t] : [];
  knownRev = remote.rev;
  saveDb(db);
  if (notify && typeof window !== 'undefined') window.dispatchEvent(new Event(DB_CHANGED_EVENT));
}

// 把一次写操作推给服务；纯本地模式下什么都不做
function pushOps(db: Db, ops: Op[]) {
  if (syncedDb !== db) return;
  pending++;
  chain = chain
    .then(async () => {
      const { rev } = (await api('/api/mutate', { ops })) as { rev: number };
      pending--;
      // 版本号不是"我上次知道的 +1"，说明中间别人也写过，拉一次全量
      if (rev === knownRev + 1) knownRev = rev;
      else await pull(db, true);
    })
    .catch((e) => {
      pending = Math.max(0, pending - 1);
      console.error('[localdb] 同步到本地服务失败:', e);
    });
}

/**
 * 启动时调用一次：接上本地服务。
 * 第一次运行会把 localStorage 里的旧数据搬上去（只补服务上没有的行），之后以服务为准。
 * 服务连不上就保持纯本地模式，不抛错。
 */
export async function initServerSync(db: Db): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    const remote = (await api('/api/db')) as { rev: number; db: Db };
    if (!localStorage.getItem(MIGRATED_KEY)) {
      const ops: Op[] = [];
      for (const t of TABLES) {
        const have = remote.db?.[t] ?? [];
        const ids = new Set(have.map((r) => r.id));
        const missing = db[t].filter((r) => {
          if (ids.has(r.id)) return false;
          if (ONE_ROW_PER_USER.has(t) && have.some((h) => h.user_id === r.user_id)) return false;
          return true;
        });
        if (missing.length) ops.push({ table: t, upsert: missing });
      }
      if (ops.length) await api('/api/mutate', { ops });
      localStorage.setItem(MIGRATED_KEY, new Date().toISOString());
    }
    syncedDb = db;
    await pull(db, false);
    ensureSeed(db);

    const check = () => {
      if (pending > 0) return;
      api('/api/rev')
        .then(({ rev }: { rev: number }) => {
          if (rev !== knownRev && pending === 0) {
            chain = chain.then(() => pull(db, true)).catch(() => {});
          }
        })
        .catch(() => {});
    };
    setInterval(check, POLL_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) check();
    });
  } catch (e) {
    console.warn('[localdb] 本地服务不可用，使用纯 localStorage 模式:', e);
  }
}

// ---------- 查询构建器 ----------

type Filter = { col: string; op: 'eq' | 'gte' | 'lte' | 'is'; value: unknown };
// data 用 any：调用方（hooks）是按 Supabase 的表类型读字段的，这里不重复建模
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Result = { data: any; error: ReturnType<typeof makeError> | null };

class QueryBuilder implements PromiseLike<Result> {
  private op: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row | Row[] | null = null;
  private filters: Filter[] = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitN: number | null = null;
  private mode: 'many' | 'single' | 'maybeSingle' = 'many';
  private returning = false; // insert/update/delete 后面有没有接 .select()

  constructor(private db: Db, private table: string) {}

  select(_columns?: string) {
    if (this.op === 'select') {
      // 普通查询
    } else {
      this.returning = true;
    }
    return this;
  }

  insert(rows: Row | Row[]) {
    this.op = 'insert';
    this.payload = rows;
    return this;
  }

  update(patch: Row) {
    this.op = 'update';
    this.payload = patch;
    return this;
  }

  delete() {
    this.op = 'delete';
    return this;
  }

  eq(col: string, value: unknown) {
    this.filters.push({ col, op: 'eq', value });
    return this;
  }

  gte(col: string, value: unknown) {
    this.filters.push({ col, op: 'gte', value });
    return this;
  }

  lte(col: string, value: unknown) {
    this.filters.push({ col, op: 'lte', value });
    return this;
  }

  is(col: string, value: unknown) {
    this.filters.push({ col, op: 'is', value });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  single() {
    this.mode = 'single';
    return this;
  }

  maybeSingle() {
    this.mode = 'maybeSingle';
    return this;
  }

  // 让 `await builder` 能用
  then<T1 = Result, T2 = never>(
    onfulfilled?: ((value: Result) => T1 | PromiseLike<T1>) | null,
    onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null,
  ): PromiseLike<T1 | T2> {
    let result: Result;
    try {
      result = this.execute();
    } catch (e) {
      result = { data: null, error: makeError(e instanceof Error ? e.message : String(e)) };
    }
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }

  private matches(row: Row): boolean {
    return this.filters.every((f) => {
      const v = row[f.col];
      switch (f.op) {
        case 'eq':
          return v === f.value;
        case 'is':
          return f.value === null ? v === null || v === undefined : v === f.value;
        case 'gte':
          return v != null && (v as string | number) >= (f.value as string | number);
        case 'lte':
          return v != null && (v as string | number) <= (f.value as string | number);
      }
    });
  }

  private execute(): Result {
    if (!(this.table in this.db)) {
      return { data: null, error: makeError(`表不存在: ${this.table}`, '42P01') };
    }
    const rows = this.db[this.table];

    switch (this.op) {
      case 'select':
        return this.finish(rows.filter((r) => this.matches(r)));

      case 'insert': {
        const list = Array.isArray(this.payload) ? this.payload : [this.payload as Row];
        const defaults = DEFAULTS[this.table] ?? (() => ({}));
        const inserted = list.map((r) => ({ id: uuid(), ...defaults(), ...r }));
        rows.push(...inserted);
        saveDb(this.db);
        pushOps(this.db, [{ table: this.table, upsert: inserted }]);
        return this.returning ? this.finish(inserted) : { data: null, error: null };
      }

      case 'update': {
        const patch = { ...(this.payload as Row) };
        if (HAS_UPDATED_AT.has(this.table) && !('updated_at' in patch)) patch.updated_at = now();
        const touched: Row[] = [];
        for (const r of rows) {
          if (this.matches(r)) {
            Object.assign(r, patch);
            touched.push(r);
          }
        }
        saveDb(this.db);
        // 只推改动的字段，服务端按 id 合并，不会盖掉别处刚改的其他字段
        if (touched.length) {
          pushOps(this.db, [{ table: this.table, upsert: touched.map((r) => ({ id: r.id, ...patch })) }]);
        }
        return this.returning ? this.finish(touched) : { data: null, error: null };
      }

      case 'delete': {
        const removed = rows.filter((r) => this.matches(r));
        this.db[this.table] = rows.filter((r) => !this.matches(r));
        saveDb(this.db);
        if (removed.length) {
          pushOps(this.db, [{ table: this.table, delete: removed.map((r) => r.id as string) }]);
        }
        return this.returning ? this.finish(removed) : { data: null, error: null };
      }
    }
  }

  // 排序、截断、single/maybeSingle 收尾；返回拷贝，避免调用方改到库里的对象
  private finish(list: Row[]): Result {
    let out = [...list];
    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      out.sort((a, b) => {
        const x = a[col] as string | number | null;
        const y = b[col] as string | number | null;
        if (x === y) return 0;
        if (x === null || x === undefined) return 1;
        if (y === null || y === undefined) return -1;
        return (x < y ? -1 : 1) * (ascending ? 1 : -1);
      });
    }
    if (this.limitN !== null) out = out.slice(0, this.limitN);
    const copies = out.map((r) => JSON.parse(JSON.stringify(r)) as Row);

    if (this.mode === 'single') {
      if (copies.length !== 1) {
        return {
          data: null,
          error: makeError(`single() 期望恰好 1 行，实际 ${copies.length} 行`, 'PGRST116'),
        };
      }
      return { data: copies[0], error: null };
    }
    if (this.mode === 'maybeSingle') {
      return { data: copies[0] ?? null, error: null };
    }
    return { data: copies, error: null };
  }
}

// ---------- 客户端 ----------

type AuthCallback = (event: string, session: typeof LOCAL_SESSION | null) => void;

export function createLocalClient() {
  const db = loadDb();
  ensureSeed(db);

  const auth = {
    async getSession() {
      return { data: { session: LOCAL_SESSION }, error: null };
    },
    async getUser() {
      return { data: { user: LOCAL_USER }, error: null };
    },
    onAuthStateChange(callback: AuthCallback) {
      // 模仿真实客户端：异步回调一次 SIGNED_IN
      const timer = setTimeout(() => callback('SIGNED_IN', LOCAL_SESSION), 0);
      return {
        data: { subscription: { unsubscribe: () => clearTimeout(timer) } },
      };
    },
    // 本地版没有登录/登出概念，这些都当成功处理
    async signOut() {
      return { error: null };
    },
    async signInWithPassword() {
      return { data: { user: LOCAL_USER, session: LOCAL_SESSION }, error: null };
    },
    async signUp() {
      return { data: { user: LOCAL_USER, session: LOCAL_SESSION }, error: null };
    },
    async resetPasswordForEmail() {
      return { data: {}, error: null };
    },
    async updateUser() {
      return { data: { user: LOCAL_USER }, error: null };
    },
  };

  return {
    auth,
    // 给 initServerSync 用的内存库引用
    _db: db,
    from(table: string) {
      return new QueryBuilder(db, table);
    },
  };
}
