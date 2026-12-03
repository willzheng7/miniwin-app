import { describe, it, expect, beforeEach } from 'vitest';
import { createLocalClient, LOCAL_USER, STORAGE_KEY } from './localdb';

// 本地假 Supabase 客户端的行为测试：覆盖 hooks 实际用到的链式调用
describe('localdb', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('auth 固定返回本地用户，onAuthStateChange 会回调一次', async () => {
    const db = createLocalClient();
    const { data } = await db.auth.getSession();
    expect(data.session?.user.id).toBe(LOCAL_USER.id);

    const events: string[] = [];
    const { data: sub } = db.auth.onAuthStateChange((event) => events.push(event));
    await new Promise((r) => setTimeout(r, 0));
    expect(events).toEqual(['SIGNED_IN']);
    sub.subscription.unsubscribe();
  });

  it('首次加载自动种下 player_stats 和 profiles（等价于云端的注册触发器）', async () => {
    const db = createLocalClient();
    const { data } = await db.from('player_stats').select('*').eq('user_id', LOCAL_USER.id).maybeSingle();
    expect(data?.points).toBe(0);
    expect(data?.level).toBe(1);
    expect(data?.achievements).toEqual([]);
    const { data: profile } = await db.from('profiles').select('*').eq('user_id', LOCAL_USER.id).maybeSingle();
    expect(profile?.user_id).toBe(LOCAL_USER.id);
  });

  it('insert 填默认值并可 select().single() 拿回', async () => {
    const db = createLocalClient();
    const { data, error } = await db
      .from('tasks')
      .insert({ user_id: LOCAL_USER.id, title: '写论文' })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(data.completed).toBe(false);
    expect(data.expanded).toBe(true);
    expect(data.total_time_seconds).toBe(0);
    expect(typeof data.created_at).toBe('string');
  });

  it('select + eq + order + limit', async () => {
    const db = createLocalClient();
    await db.from('tasks').insert([
      { user_id: LOCAL_USER.id, title: 'A', created_at: '2026-01-01T00:00:00.000Z' },
      { user_id: LOCAL_USER.id, title: 'B', created_at: '2026-01-03T00:00:00.000Z' },
      { user_id: LOCAL_USER.id, title: 'C', created_at: '2026-01-02T00:00:00.000Z' },
    ]);
    const { data } = await db
      .from('tasks')
      .select('*')
      .eq('user_id', LOCAL_USER.id)
      .order('created_at', { ascending: false })
      .limit(2);
    expect(data.map((t: { title: string }) => t.title)).toEqual(['B', 'C']);
  });

  it('update 只改匹配行并刷新 updated_at；delete 删掉匹配行', async () => {
    const db = createLocalClient();
    const { data: t1 } = await db.from('tasks').insert({ user_id: LOCAL_USER.id, title: 'A' }).select().single();
    const { data: t2 } = await db.from('tasks').insert({ user_id: LOCAL_USER.id, title: 'B' }).select().single();

    const { error } = await db.from('tasks').update({ completed: true }).eq('id', t1.id);
    expect(error).toBeNull();
    const { data: rows } = await db.from('tasks').select('*').order('title');
    expect(rows[0].completed).toBe(true);
    expect(rows[1].completed).toBe(false);
    expect(rows[0].updated_at >= rows[0].created_at).toBe(true);

    await db.from('tasks').delete().eq('id', t2.id);
    const { data: left } = await db.from('tasks').select('*');
    expect(left).toHaveLength(1);
  });

  it('gte/lte 按日期字符串过滤，is(null) 匹配空值', async () => {
    const db = createLocalClient();
    await db.from('daily_stats').insert([
      { user_id: LOCAL_USER.id, date: '2026-09-01', tasks_completed: 1 },
      { user_id: LOCAL_USER.id, date: '2026-09-02', tasks_completed: 2 },
      { user_id: LOCAL_USER.id, date: '2026-09-05', tasks_completed: 5 },
    ]);
    const { data } = await db
      .from('daily_stats')
      .select('*')
      .gte('date', '2026-09-02')
      .lte('date', '2026-09-04')
      .order('date', { ascending: true });
    expect(data.map((d: { date: string }) => d.date)).toEqual(['2026-09-02']);

    await db.from('task_timer_sessions').insert([
      { user_id: LOCAL_USER.id, task_id: 'x', paused_at: null },
      { user_id: LOCAL_USER.id, task_id: 'x', paused_at: '2026-09-01T00:00:00.000Z' },
    ]);
    const { data: active } = await db.from('task_timer_sessions').select('*').is('paused_at', null);
    expect(active).toHaveLength(1);
  });

  it('single 找不到行时返回 error，maybeSingle 返回 null', async () => {
    const db = createLocalClient();
    const { data, error } = await db.from('tasks').select('*').eq('id', 'nope').single();
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    const { data: d2, error: e2 } = await db.from('tasks').select('*').eq('id', 'nope').maybeSingle();
    expect(d2).toBeNull();
    expect(e2).toBeNull();
  });

  it('数据写进 localStorage，新建客户端能读回', async () => {
    const db = createLocalClient();
    await db.from('tasks').insert({ user_id: LOCAL_USER.id, title: '持久化' });
    expect(localStorage.getItem(STORAGE_KEY)).toContain('持久化');

    const db2 = createLocalClient();
    const { data } = await db2.from('tasks').select('*');
    expect(data).toHaveLength(1);
    expect(data[0].title).toBe('持久化');
  });
});
