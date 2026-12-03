import { Achievement } from '@/types/gamification';
import { cn } from '@/lib/utils';
import { Lock } from 'lucide-react';

interface AchievementBadgeProps {
  achievement: Achievement;
  unlocked: boolean;
  isNew?: boolean;
}

export const AchievementBadge = ({
  achievement,
  unlocked,
  isNew = false,
}: AchievementBadgeProps) => {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center p-4 rounded-2xl border-2 transition-all duration-300",
        unlocked
          ? "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-700"
          : "bg-secondary/50 border-border opacity-60",
        isNew && "ring-2 ring-primary ring-offset-2 animate-pulse"
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "text-4xl mb-2 transition-transform",
          unlocked ? "grayscale-0" : "grayscale"
        )}
      >
        {unlocked ? (
          achievement.icon
        ) : (
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <Lock className="w-5 h-5 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Name */}
      <h4
        className={cn(
          "text-sm font-semibold text-center",
          unlocked ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {achievement.name}
      </h4>

      {/* Description */}
      <p className="text-xs text-muted-foreground text-center mt-1">
        {achievement.description}
      </p>

      {/* New Badge */}
      {isNew && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 bg-primary text-primary-foreground text-xs font-bold rounded-full">
          新!
        </div>
      )}
    </div>
  );
};
