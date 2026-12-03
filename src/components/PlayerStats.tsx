import { PlayerStats as PlayerStatsType, Level, ACHIEVEMENTS } from '@/types/gamification';
import { Flame, Star, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PlayerStatsProps {
  stats: PlayerStatsType;
  currentLevel: Level;
  progressToNextLevel: number;
  onOpenAchievements: () => void;
}

export const PlayerStats = ({
  stats,
  currentLevel,
  progressToNextLevel,
  onOpenAchievements,
}: PlayerStatsProps) => {
  const unlockedCount = stats.achievements.length;
  const totalCount = ACHIEVEMENTS.length;

  return (
    <div className="flex items-center gap-4">
      {/* Level & Progress */}
      <div className="flex items-center gap-2">
        <span className="text-2xl">{currentLevel.icon}</span>
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Lv.{currentLevel.level}</span>
          <span className="text-sm font-medium text-foreground">{currentLevel.name}</span>
        </div>
      </div>

      {/* Points */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 rounded-full">
        <Star className="w-4 h-4 text-primary" />
        <span className="text-sm font-semibold text-primary">{stats.points}</span>
      </div>

      {/* Streak */}
      {stats.streak > 0 && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 dark:bg-orange-900/30 rounded-full">
          <Flame className="w-4 h-4 text-orange-500" />
          <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
            {stats.streak}天
          </span>
        </div>
      )}

      {/* Achievements Button */}
      <button
        onClick={onOpenAchievements}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors",
          "bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-200 dark:hover:bg-amber-900/50"
        )}
      >
        <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
          {unlockedCount}/{totalCount}
        </span>
      </button>
    </div>
  );
};
