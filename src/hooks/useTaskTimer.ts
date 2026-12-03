import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface TimerState {
  isRunning: boolean;
  totalSeconds: number;
  sessionId: string | null;
}

export const useTaskTimer = (taskId: string) => {
  const { user } = useAuth();
  const [state, setState] = useState<TimerState>({
    isRunning: false,
    totalSeconds: 0,
    sessionId: null,
  });
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveRef = useRef<number>(0);
  const baseSecondsRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);

  // 后台页面的 interval 可能被降频，所以显示值必须由真实时间推导。
  const getCurrentTotal = useCallback(() => (
    startedAtRef.current === null
      ? baseSecondsRef.current
      : baseSecondsRef.current + Math.floor((Date.now() - startedAtRef.current) / 1000)
  ), []);

  // Format seconds to HH:MM:SS
  const formatTime = useCallback((seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  // Load existing timer session
  useEffect(() => {
    if (!user || !taskId) return;

    const loadSession = async () => {
      const { data, error } = await supabase
        .from('task_timer_sessions')
        .select('*')
        .eq('task_id', taskId)
        .eq('user_id', user.id)
        .is('subtask_id', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error loading timer session:', error);
        return;
      }

      if (data) {
        let totalSeconds = data.total_seconds || 0;
        
        // If timer was running, calculate elapsed time since started_at
        if (data.is_active && data.started_at && !data.paused_at) {
          baseSecondsRef.current = data.total_seconds || 0;
          startedAtRef.current = new Date(data.started_at).getTime();
          totalSeconds = getCurrentTotal();
        } else {
          baseSecondsRef.current = totalSeconds;
          startedAtRef.current = null;
        }

        setState({
          isRunning: data.is_active && !data.paused_at,
          totalSeconds,
          sessionId: data.id,
        });
      }
    };

    loadSession();
  }, [user, taskId, getCurrentTotal]);

  // Timer tick
  useEffect(() => {
    if (state.isRunning) {
      intervalRef.current = setInterval(() => {
        setState(prev => ({ ...prev, totalSeconds: getCurrentTotal() }));
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.isRunning, getCurrentTotal]);

  // Auto-save every 30 seconds while running
  useEffect(() => {
    if (!state.isRunning || !state.sessionId || !user) return;

    const now = Date.now();
    const currentTotal = getCurrentTotal();
    if (now - lastSaveRef.current >= 30000) {
      lastSaveRef.current = now;
      // Update both total_seconds AND started_at to prevent double-counting on refresh
      supabase.from('task_timer_sessions')
        .update({ 
          total_seconds: currentTotal,
          started_at: new Date().toISOString(),
        })
        .eq('id', state.sessionId)
        .then(({ error }) => {
          if (error) console.error('Auto-save error:', error);
          else {
            baseSecondsRef.current = currentTotal;
            startedAtRef.current = Date.now();
          }
        });
    }
  }, [state.totalSeconds, state.isRunning, state.sessionId, user, getCurrentTotal]);

  const start = useCallback(async () => {
    if (!user || !taskId) return;

    if (state.sessionId) {
      // Resume existing session
      const { error } = await supabase
        .from('task_timer_sessions')
        .update({
          is_active: true,
          paused_at: null,
          started_at: new Date().toISOString(),
        })
        .eq('id', state.sessionId);

      if (!error) {
        baseSecondsRef.current = state.totalSeconds;
        startedAtRef.current = Date.now();
        setState(prev => ({ ...prev, isRunning: true }));
        lastSaveRef.current = Date.now();
      }
    } else {
      // Create new session
      const { data, error } = await supabase
        .from('task_timer_sessions')
        .insert({
          task_id: taskId,
          user_id: user.id,
          started_at: new Date().toISOString(),
          is_active: true,
          total_seconds: 0,
        })
        .select()
        .single();

      if (!error && data) {
        baseSecondsRef.current = 0;
        startedAtRef.current = Date.now();
        setState({
          isRunning: true,
          totalSeconds: 0,
          sessionId: data.id,
        });
        lastSaveRef.current = Date.now();
      }
    }
  }, [user, taskId, state.sessionId, state.totalSeconds]);

  const pause = useCallback(async () => {
    if (!state.sessionId) return;
    const currentTotal = getCurrentTotal();

    const { error } = await supabase
      .from('task_timer_sessions')
      .update({
        is_active: false,
        paused_at: new Date().toISOString(),
        total_seconds: currentTotal,
      })
      .eq('id', state.sessionId);

    if (!error) {
      baseSecondsRef.current = currentTotal;
      startedAtRef.current = null;
      setState(prev => ({ ...prev, isRunning: false }));
    }
  }, [state.sessionId, getCurrentTotal]);

  const stop = useCallback(async () => {
    if (!state.sessionId || !user) return state.totalSeconds;
    const currentTotal = getCurrentTotal();

    // Save final time to session
    await supabase
      .from('task_timer_sessions')
      .update({
        is_active: false,
        paused_at: new Date().toISOString(),
        total_seconds: currentTotal,
      })
      .eq('id', state.sessionId);

    // Update task total time
    await supabase
      .from('tasks')
      .update({ total_time_seconds: currentTotal })
      .eq('id', taskId);

    // Update daily stats with focus time (round to nearest minute, minimum 1 if any time was tracked)
    const today = new Date().toISOString().split('T')[0];
    const focusMinutes = currentTotal > 0
      ? Math.max(1, Math.round(currentTotal / 60))
      : 0;
    
    if (focusMinutes > 0) {
      const { data: existingStats } = await supabase
        .from('daily_stats')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (existingStats) {
        await supabase
          .from('daily_stats')
          .update({
            focus_minutes: (existingStats.focus_minutes || 0) + focusMinutes,
          })
          .eq('id', existingStats.id);
      } else {
        await supabase.from('daily_stats').insert({
          user_id: user.id,
          date: today,
          focus_minutes: focusMinutes,
        });
      }
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    const finalTime = currentTotal;
    baseSecondsRef.current = 0;
    startedAtRef.current = null;
    setState({ isRunning: false, totalSeconds: 0, sessionId: null });
    
    return finalTime;
  }, [state.sessionId, state.totalSeconds, user, taskId, getCurrentTotal]);

  return {
    isRunning: state.isRunning,
    totalSeconds: state.totalSeconds,
    formattedTime: formatTime(state.totalSeconds),
    start,
    pause,
    stop,
  };
};
