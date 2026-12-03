import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { PlayerStats, ACHIEVEMENTS, POINTS, getLevelFromPoints as getLevelFn, getNextLevel as getNextLevelFn } from '@/types/gamification';

const getTodayString = () => new Date().toISOString().split('T')[0];

export const useGamification = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<PlayerStats>({
    points: 0,
    level: 1,
    streak: 0,
    lastActiveDate: null,
    totalTasksCompleted: 0,
    totalSubTasksCompleted: 0,
    achievements: [],
  });
  // Start with loading = false to avoid blocking UI
  const [loading, setLoading] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [pointsEarned, setPointsEarned] = useState<{ amount: number; id: number } | null>(null);

  // Fetch stats from database
  useEffect(() => {
    if (!user) {
      setHasInitialized(true);
      return;
    }

    const fetchStats = async () => {
      if (!hasInitialized) {
        setLoading(true);
      }
      const { data, error } = await supabase
        .from('player_stats')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching stats:', error);
        setLoading(false);
        return;
      }

      if (data) {
        setStats({
          points: data.points,
          level: data.level,
          streak: data.streak,
          lastActiveDate: data.last_active_date,
          totalTasksCompleted: data.total_tasks_completed,
          totalSubTasksCompleted: data.total_subtasks_completed,
          achievements: data.achievements || [],
        });
      }
      setLoading(false);
      setHasInitialized(true);
    };

    fetchStats();
  }, [user, hasInitialized]);

  const getCurrentLevel = useCallback(() => {
    return getLevelFn(stats.points);
  }, [stats.points]);

  const getNextLevel = useCallback(() => {
    const currentLevel = getCurrentLevel();
    return getNextLevelFn(currentLevel);
  }, [getCurrentLevel]);

  const getProgressToNextLevel = useCallback(() => {
    const current = getCurrentLevel();
    const next = getNextLevel();
    if (!next) return 100;
    
    const progressPoints = stats.points - current.minPoints;
    const totalNeeded = next.minPoints - current.minPoints;
    return Math.min(100, (progressPoints / totalNeeded) * 100);
  }, [stats.points, getCurrentLevel, getNextLevel]);

  const checkAndUpdateStreak = useCallback(() => {
    const today = getTodayString();
    const lastActive = stats.lastActiveDate;
    
    if (!lastActive) {
      return { newStreak: 1, isFirstToday: true };
    }
    
    const lastDate = new Date(lastActive);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return { newStreak: stats.streak, isFirstToday: false };
    } else if (diffDays === 1) {
      return { newStreak: stats.streak + 1, isFirstToday: true };
    } else {
      return { newStreak: 1, isFirstToday: true };
    }
  }, [stats.lastActiveDate, stats.streak]);

  const checkAchievements = useCallback((newStats: PlayerStats) => {
    const unlocked: string[] = [];
    
    ACHIEVEMENTS.forEach(achievement => {
      if (!newStats.achievements.includes(achievement.id) && achievement.condition(newStats)) {
        unlocked.push(achievement.id);
      }
    });
    
    return unlocked;
  }, []);

  const addPoints = useCallback(async (basePoints: number, isMainTask: boolean = false) => {
    if (!user) return;

    const { newStreak, isFirstToday } = checkAndUpdateStreak();
    
    let totalPoints = basePoints;
    if (isFirstToday) {
      totalPoints += POINTS.FIRST_TODAY;
    }
    if (newStreak > 1) {
      totalPoints += Math.min(POINTS.STREAK_BONUS, newStreak * 2);
    }

    const newPoints = stats.points + totalPoints;
    const oldLevel = getLevelFn(stats.points);
    const newLevel = getLevelFn(newPoints);

    const newStats: PlayerStats = {
      points: newPoints,
      level: newLevel.level,
      streak: newStreak,
      lastActiveDate: getTodayString(),
      totalTasksCompleted: isMainTask ? stats.totalTasksCompleted + 1 : stats.totalTasksCompleted,
      totalSubTasksCompleted: !isMainTask ? stats.totalSubTasksCompleted + 1 : stats.totalSubTasksCompleted,
      achievements: stats.achievements,
    };

    // Check for level up
    if (newLevel.level > oldLevel.level) {
      setLevelUp(newLevel.level);
    }

    // Check for new achievements
    const unlocked = checkAchievements(newStats);
    if (unlocked.length > 0) {
      newStats.achievements = [...newStats.achievements, ...unlocked];
      setNewAchievements(unlocked);
    }

    // Calculate max streak
    const maxStreak = Math.max(stats.streak, newStreak);

    // Update player_stats database
    const { error } = await supabase
      .from('player_stats')
      .update({
        points: newStats.points,
        level: newStats.level,
        streak: newStats.streak,
        max_streak: maxStreak,
        last_active_date: newStats.lastActiveDate,
        total_tasks_completed: newStats.totalTasksCompleted,
        total_subtasks_completed: newStats.totalSubTasksCompleted,
        achievements: newStats.achievements,
      })
      .eq('user_id', user.id);

    if (error) {
      console.error('Error updating stats:', error);
      return;
    }

    // Update daily_stats
    const today = getTodayString();
    const { data: existingDailyStats } = await supabase
      .from('daily_stats')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (existingDailyStats) {
      await supabase
        .from('daily_stats')
        .update({
          tasks_completed: existingDailyStats.tasks_completed + (isMainTask ? 1 : 0),
          subtasks_completed: existingDailyStats.subtasks_completed + (!isMainTask ? 1 : 0),
        })
        .eq('id', existingDailyStats.id);
    } else {
      await supabase.from('daily_stats').insert({
        user_id: user.id,
        date: today,
        tasks_completed: isMainTask ? 1 : 0,
        subtasks_completed: !isMainTask ? 1 : 0,
      });
    }

    setStats(newStats);
    setPointsEarned({ amount: totalPoints, id: Date.now() });
  }, [user, stats, checkAndUpdateStreak, checkAchievements]);

  const clearLevelUp = useCallback(() => setLevelUp(null), []);
  const clearNewAchievements = useCallback(() => setNewAchievements([]), []);
  const clearPointsEarned = useCallback(() => setPointsEarned(null), []);

  const getAchievementById = useCallback((id: string) => {
    return ACHIEVEMENTS.find(a => a.id === id);
  }, []);

  return {
    stats,
    loading,
    currentLevel: getCurrentLevel(),
    nextLevel: getNextLevel(),
    progressToNextLevel: getProgressToNextLevel(),
    addPoints,
    levelUp,
    clearLevelUp,
    newAchievements,
    clearNewAchievements,
    pointsEarned,
    clearPointsEarned,
    getAchievementById,
    allAchievements: ACHIEVEMENTS,
  };
};
