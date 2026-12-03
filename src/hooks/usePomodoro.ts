import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase as db } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export type PomodoroPhase = 'work' | 'shortBreak' | 'longBreak' | 'idle';

interface PomodoroSettings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  pomodorosUntilLongBreak: number;
}

interface UsePomodoroReturn {
  phase: PomodoroPhase;
  timeLeft: number;
  isRunning: boolean;
  completedPomodoros: number;
  todayPomodoros: number;
  settings: PomodoroSettings;
  start: () => void;
  pause: () => void;
  reset: () => void;
  skip: () => void;
  updateSettings: (newSettings: Partial<PomodoroSettings>) => void;
}

const DEFAULT_SETTINGS: PomodoroSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  pomodorosUntilLongBreak: 4,
};

export const usePomodoro = (onPomodoroComplete?: () => void): UsePomodoroReturn => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [phase, setPhase] = useState<PomodoroPhase>('idle');
  const [timeLeft, setTimeLeft] = useState(settings.workMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const [todayPomodoros, setTodayPomodoros] = useState(0);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStartRef = useRef<Date | null>(null);
  const phaseEndsAtRef = useRef<number | null>(null);

  // Fetch today's pomodoro count
  useEffect(() => {
    if (!user) return;

    const fetchTodayStats = async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await db
        .from('daily_stats')
        .select('pomodoros_completed')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (data) {
        setTodayPomodoros(data.pomodoros_completed);
      }
    };

    fetchTodayStats();
  }, [user]);

  const getPhaseTime = useCallback((p: PomodoroPhase) => {
    switch (p) {
      case 'work':
        return settings.workMinutes * 60;
      case 'shortBreak':
        return settings.shortBreakMinutes * 60;
      case 'longBreak':
        return settings.longBreakMinutes * 60;
      default:
        return settings.workMinutes * 60;
    }
  }, [settings]);

  const saveSession = useCallback(async (completed: boolean, durationMinutes: number) => {
    if (!user || !sessionStartRef.current) return;

    const today = new Date().toISOString().split('T')[0];

    // Save pomodoro session
    await db.from('pomodoro_sessions').insert({
      user_id: user.id,
      started_at: sessionStartRef.current.toISOString(),
      completed_at: new Date().toISOString(),
      duration_minutes: durationMinutes,
      is_completed: completed,
    });

    if (completed) {
      // Update daily stats
      const { data: existingStats } = await db
        .from('daily_stats')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (existingStats) {
        await db
          .from('daily_stats')
          .update({
            pomodoros_completed: existingStats.pomodoros_completed + 1,
            focus_minutes: existingStats.focus_minutes + durationMinutes,
          })
          .eq('id', existingStats.id);
      } else {
        await db.from('daily_stats').insert({
          user_id: user.id,
          date: today,
          pomodoros_completed: 1,
          focus_minutes: durationMinutes,
        });
      }

      setTodayPomodoros((prev) => prev + 1);
    }

    sessionStartRef.current = null;
  }, [user]);

  const moveToNextPhase = useCallback(() => {
    if (phase === 'work') {
      const newCompleted = completedPomodoros + 1;
      setCompletedPomodoros(newCompleted);
      saveSession(true, settings.workMinutes);
      onPomodoroComplete?.();

      // Determine next break type
      if (newCompleted % settings.pomodorosUntilLongBreak === 0) {
        setPhase('longBreak');
        setTimeLeft(settings.longBreakMinutes * 60);
      } else {
        setPhase('shortBreak');
        setTimeLeft(settings.shortBreakMinutes * 60);
      }
    } else {
      // After break, go back to work
      setPhase('work');
      setTimeLeft(settings.workMinutes * 60);
    }
    setIsRunning(false);
  }, [phase, completedPomodoros, settings, saveSession, onPomodoroComplete]);

  // Timer tick
  useEffect(() => {
    if (isRunning && phaseEndsAtRef.current !== null) {
      intervalRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((phaseEndsAtRef.current! - Date.now()) / 1000));
        if (remaining === 0) {
          phaseEndsAtRef.current = null;
          setTimeLeft(0);
          moveToNextPhase();
        } else {
          setTimeLeft(remaining);
        }
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft, moveToNextPhase]);

  const start = useCallback(() => {
    const now = Date.now();
    if (phase === 'idle') {
      setPhase('work');
      setTimeLeft(settings.workMinutes * 60);
      phaseEndsAtRef.current = now + settings.workMinutes * 60 * 1000;
    } else {
      phaseEndsAtRef.current = now + timeLeft * 1000;
    }
    if (phase === 'work' && !sessionStartRef.current) {
      sessionStartRef.current = new Date();
    }
    setIsRunning(true);
  }, [phase, settings.workMinutes, timeLeft]);

  const pause = useCallback(() => {
    if (phaseEndsAtRef.current !== null) {
      setTimeLeft(Math.max(0, Math.ceil((phaseEndsAtRef.current - Date.now()) / 1000)));
    }
    phaseEndsAtRef.current = null;
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    phaseEndsAtRef.current = null;
    setIsRunning(false);
    setPhase('idle');
    setTimeLeft(settings.workMinutes * 60);
    setCompletedPomodoros(0);
    sessionStartRef.current = null;
  }, [settings.workMinutes]);

  const skip = useCallback(() => {
    if (phase === 'work' && sessionStartRef.current) {
      // Save incomplete session
      const elapsedMinutes = Math.floor((settings.workMinutes * 60 - timeLeft) / 60);
      if (elapsedMinutes > 0) {
        saveSession(false, elapsedMinutes);
      }
    }
    moveToNextPhase();
  }, [phase, settings.workMinutes, timeLeft, saveSession, moveToNextPhase]);

  const updateSettings = useCallback((newSettings: Partial<PomodoroSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

  return {
    phase,
    timeLeft,
    isRunning,
    completedPomodoros,
    todayPomodoros,
    settings,
    start,
    pause,
    reset,
    skip,
    updateSettings,
  };
};
