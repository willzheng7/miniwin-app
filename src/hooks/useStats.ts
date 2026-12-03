import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format, subDays } from 'date-fns';

export interface DailyStat {
  date: string;
  tasksCompleted: number;
  subtasksCompleted: number;
  pomodorosCompleted: number;
  focusMinutes: number;
}

export interface StatsOverview {
  totalTasks: number;
  totalSubtasks: number;
  totalPomodoros: number;
  totalFocusMinutes: number;
  currentStreak: number;
  maxStreak: number;
  achievementsUnlocked: number;
  totalAchievements: number;
}

interface UseStatsReturn {
  dailyStats: DailyStat[];
  overview: StatsOverview;
  loading: boolean;
  fetchStats: (days: number) => Promise<void>;
}

export const useStats = (): UseStatsReturn => {
  const { user } = useAuth();
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [overview, setOverview] = useState<StatsOverview>({
    totalTasks: 0,
    totalSubtasks: 0,
    totalPomodoros: 0,
    totalFocusMinutes: 0,
    currentStreak: 0,
    maxStreak: 0,
    achievementsUnlocked: 0,
    totalAchievements: 10, // From ACHIEVEMENTS array
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async (days: number = 7) => {
    if (!user) return;

    setLoading(true);

    const startDate = format(subDays(new Date(), days - 1), 'yyyy-MM-dd');
    const endDate = format(new Date(), 'yyyy-MM-dd');

    // Fetch daily stats
    const { data: statsData } = await supabase
      .from('daily_stats')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    // Fetch player stats for overview
    const { data: playerData } = await supabase
      .from('player_stats')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    // Create array of all days with data or zeros
    const allDays: DailyStat[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const existingData = statsData?.find((s) => s.date === date);
      
      allDays.push({
        date,
        tasksCompleted: existingData?.tasks_completed || 0,
        subtasksCompleted: existingData?.subtasks_completed || 0,
        pomodorosCompleted: existingData?.pomodoros_completed || 0,
        focusMinutes: existingData?.focus_minutes || 0,
      });
    }

    setDailyStats(allDays);

    // Calculate overview
    const totalStats = allDays.reduce(
      (acc, day) => ({
        tasks: acc.tasks + day.tasksCompleted,
        subtasks: acc.subtasks + day.subtasksCompleted,
        pomodoros: acc.pomodoros + day.pomodorosCompleted,
        focusMinutes: acc.focusMinutes + day.focusMinutes,
      }),
      { tasks: 0, subtasks: 0, pomodoros: 0, focusMinutes: 0 }
    );

    setOverview({
      totalTasks: playerData?.total_tasks_completed || 0,
      totalSubtasks: playerData?.total_subtasks_completed || 0,
      totalPomodoros: totalStats.pomodoros,
      totalFocusMinutes: totalStats.focusMinutes,
      currentStreak: playerData?.streak || 0,
      maxStreak: playerData?.max_streak || playerData?.streak || 0,
      achievementsUnlocked: playerData?.achievements?.length || 0,
      totalAchievements: 10,
    });

    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchStats(7);
  }, [fetchStats]);

  return {
    dailyStats,
    overview,
    loading,
    fetchStats,
  };
};
