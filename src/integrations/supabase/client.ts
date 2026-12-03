// 本地版：这里不再连 Supabase 云端，而是导出一个 localStorage 实现的同形客户端。
// hooks 里的 supabase.from(...) / supabase.auth.* 调用保持不变，实现见 src/lib/localdb.ts。
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { createLocalClient, initServerSync } from '@/lib/localdb';

// 只实现了项目用到的 API 子集，类型上仍按 SupabaseClient 对待，方便 hooks 保持原样
const local = createLocalClient();
export const supabase = local as unknown as SupabaseClient<Database>;

// 接上本地服务（拉全量数据）；main.tsx 等它结束再渲染，保证首屏读到的是服务上的数据
export const dbReady = initServerSync(local._db);
