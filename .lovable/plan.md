
# 修复页面自动刷新和加载问题

## 问题根源

### 1. Supabase 客户端重复创建
三个 hooks 文件各自创建了独立的 Supabase 客户端实例：
- `useTasks.ts` - 第 6-9 行
- `useGamification.ts` - 第 6-9 行  
- `useStats.ts` - 第 6-9 行

**影响**: 每个客户端独立管理认证状态，切换浏览器 Tab 后可能导致状态不同步，触发重新加载。

### 2. React Ref 警告
`PinnedHourBlock` 和 `TaskItem` 组件作为函数组件无法接收 ref，但代码中尝试传递 ref。

---

## 修复方案

### 修改 1: 统一使用共享 Supabase 客户端

**文件**: `src/hooks/useTasks.ts`

移除重复的客户端创建，改用已存在的共享客户端：

```typescript
// 删除这些行:
// const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
// const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// const db = createClient(supabaseUrl, supabaseKey);

// 替换为:
import { supabase } from "@/integrations/supabase/client";
```

将所有 `db` 调用改为 `supabase`。

---

**文件**: `src/hooks/useGamification.ts`

同样的修改：
```typescript
// 删除重复的客户端创建
// 使用共享客户端
import { supabase } from "@/integrations/supabase/client";
```

---

**文件**: `src/hooks/useStats.ts`

同样的修改：
```typescript
import { supabase } from "@/integrations/supabase/client";
```

---

### 修改 2: 修复 React Ref 警告

**文件**: `src/components/PinnedHourBlock.tsx`

如果未来需要支持 ref，使用 `forwardRef`。当前检查是否有不必要的 ref 传递。

---

### 修改 3: 优化加载状态逻辑

**文件**: `src/pages/Index.tsx`

确保 `statsLoading` 变量正确获取：

```typescript
const {
  stats,
  loading: statsLoading,  // 确保重命名正确
  // ...
} = useGamification();
```

---

## 预期效果

1. **消除重复客户端**: 所有 hooks 共享同一个 Supabase 客户端，认证状态保持同步
2. **减少不必要的重新加载**: Tab 切换不再触发认证状态不一致
3. **消除控制台警告**: 修复 ref 相关的警告
4. **改善用户体验**: 页面响应更流畅，无需等待多个加载状态

---

## 涉及文件

| 文件 | 修改内容 |
|------|----------|
| `src/hooks/useTasks.ts` | 使用共享 Supabase 客户端 |
| `src/hooks/useGamification.ts` | 使用共享 Supabase 客户端 |
| `src/hooks/useStats.ts` | 使用共享 Supabase 客户端 |
| `src/pages/Index.tsx` | 确认 statsLoading 变量引用正确 |
