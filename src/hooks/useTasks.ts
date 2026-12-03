import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Task, SubTask } from '@/types/task';
import { DB_CHANGED_EVENT } from '@/lib/localdb';

export const useTasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  // Start with loading = false to avoid blocking UI; data loads in background
  const [loading, setLoading] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  // 别处（Claude CLI / 另一个窗口）改了数据时 +1，触发重新读取
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const onChanged = () => setReloadTick((t) => t + 1);
    window.addEventListener(DB_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(DB_CHANGED_EVENT, onChanged);
  }, []);

  // Fetch tasks from database
  useEffect(() => {
    if (!user) {
      setTasks([]);
      setHasInitialized(true);
      return;
    }

    const fetchTasks = async () => {
      // Only show loading on first fetch, not on subsequent refreshes
      if (!hasInitialized) {
        setLoading(true);
      }
      
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (tasksError) {
        console.error('Error fetching tasks:', tasksError);
        setLoading(false);
        return;
      }

      const { data: subtasksData, error: subtasksError } = await supabase
        .from('subtasks')
        .select('*')
        .eq('user_id', user.id);

      if (subtasksError) {
        console.error('Error fetching subtasks:', subtasksError);
        setLoading(false);
        return;
      }

      // Combine tasks with subtasks
      const tasksWithSubtasks: Task[] = (tasksData || []).map((task: any) => ({
        id: task.id,
        title: task.title,
        completed: task.completed,
        expanded: task.expanded,
        createdAt: new Date(task.created_at).getTime(),
        completedAt: task.completed_at ? new Date(task.completed_at).getTime() : undefined,
        totalTimeSeconds: task.total_time_seconds || 0,
        conclusion: task.conclusion || undefined,
        conclusionRead: !!task.conclusion_read,
        subTasks: (subtasksData || [])
          .filter((st: any) => st.task_id === task.id)
          .sort((a: any, b: any) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0))
          .map((st: any) => ({
            id: st.id,
            title: st.title,
            completed: st.completed,
            createdAt: new Date(st.created_at).getTime(),
            completedAt: st.completed_at ? new Date(st.completed_at).getTime() : undefined,
            totalTimeSeconds: st.time_seconds || 0,
            conclusion: st.conclusion || undefined,
          })),
      }));

      setTasks(tasksWithSubtasks);
      setLoading(false);
      setHasInitialized(true);
    };

    fetchTasks();
  }, [user, hasInitialized, reloadTick]);

  const addTask = useCallback(async (title: string) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
        title,
        completed: false,
        expanded: true,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding task:', error);
      return;
    }

    if (!data) return;

    const newTask: Task = {
      id: data.id,
      title: data.title,
      completed: data.completed,
      expanded: data.expanded,
      createdAt: new Date(data.created_at).getTime(),
      subTasks: [],
    };

    setTasks((prev) => [newTask, ...prev]);
  }, [user]);

  const deleteTask = useCallback(async (taskId: string) => {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) {
      console.error('Error deleting task:', error);
      return;
    }

    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  const toggleTask = useCallback(async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const newCompleted = !task.completed;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    const { error } = await supabase
      .from('tasks')
      .update({ completed: newCompleted, completed_at: completedAt })
      .eq('id', taskId);

    if (error) {
      console.error('Error toggling task:', error);
      return;
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { 
        ...t, 
        completed: newCompleted,
        completedAt: completedAt ? new Date(completedAt).getTime() : undefined
      } : t))
    );
  }, [tasks]);

  const toggleTaskExpanded = useCallback(async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const { error } = await supabase
      .from('tasks')
      .update({ expanded: !task.expanded })
      .eq('id', taskId);

    if (error) {
      console.error('Error toggling expanded:', error);
      return;
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, expanded: !t.expanded } : t))
    );
  }, [tasks]);

  const addSubTask = useCallback(async (taskId: string, title: string) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('subtasks')
      .insert({
        task_id: taskId,
        user_id: user.id,
        title,
        completed: false,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding subtask:', error);
      return;
    }

    if (!data) return;

    const newSubTask: SubTask = {
      id: data.id,
      title: data.title,
      completed: data.completed,
      createdAt: new Date(data.created_at).getTime(),
    };

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, subTasks: [...t.subTasks, newSubTask] } : t
      )
    );
  }, [user]);

  const toggleSubTask = useCallback(async (taskId: string, subTaskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    const subTask = task?.subTasks.find((st) => st.id === subTaskId);
    if (!subTask) return;

    const newCompleted = !subTask.completed;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    const { error } = await supabase
      .from('subtasks')
      .update({ completed: newCompleted, completed_at: completedAt })
      .eq('id', subTaskId);

    if (error) {
      console.error('Error toggling subtask:', error);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subTasks: t.subTasks.map((st) =>
                st.id === subTaskId ? { 
                  ...st, 
                  completed: newCompleted,
                  completedAt: completedAt ? new Date(completedAt).getTime() : undefined
                } : st
              ),
            }
          : t
      )
    );
  }, [tasks]);

  const deleteSubTask = useCallback(async (taskId: string, subTaskId: string) => {
    const { error } = await supabase
      .from('subtasks')
      .delete()
      .eq('id', subTaskId);

    if (error) {
      console.error('Error deleting subtask:', error);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subTasks: t.subTasks.filter((st) => st.id !== subTaskId) }
          : t
      )
    );
  }, []);

  // 把结论标为已读
  const markConclusionRead = useCallback(async (taskId: string) => {
    const { error } = await supabase
      .from('tasks')
      .update({ conclusion_read: true } as any)
      .eq('id', taskId);

    if (error) {
      console.error('Error marking conclusion read:', error);
      return;
    }

    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, conclusionRead: true } : t)));
  }, []);

  const getTaskProgress = useCallback((task: Task) => {
    const total = task.subTasks.length;
    const completedSubTasks = task.subTasks.filter((st) => st.completed).length;
    const isComplete = task.completed || (total > 0 && completedSubTasks === total);
    return { total, completed: completedSubTasks, isComplete };
  }, []);

  return {
    tasks,
    loading,
    addTask,
    deleteTask,
    toggleTask,
    toggleTaskExpanded,
    addSubTask,
    toggleSubTask,
    deleteSubTask,
    markConclusionRead,
    getTaskProgress,
  };
};
