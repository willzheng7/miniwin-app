import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Achievement, ACHIEVEMENTS } from '@/types/gamification';
import { AchievementBadge } from './AchievementBadge';

interface AchievementsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unlockedAchievements: string[];
  newAchievements?: string[];
}

export const AchievementsModal = ({
  open,
  onOpenChange,
  unlockedAchievements,
  newAchievements = [],
}: AchievementsModalProps) => {
  const unlockedSet = new Set(unlockedAchievements);
  const newSet = new Set(newAchievements);
  
  const unlocked = ACHIEVEMENTS.filter(a => unlockedSet.has(a.id));
  const locked = ACHIEVEMENTS.filter(a => !unlockedSet.has(a.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            🏆 成就墙
            <span className="text-sm font-normal text-muted-foreground">
              ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Unlocked */}
          {unlocked.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                已解锁 ✨
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {unlocked.map(achievement => (
                  <AchievementBadge
                    key={achievement.id}
                    achievement={achievement}
                    unlocked={true}
                    isNew={newSet.has(achievement.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Locked */}
          {locked.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                未解锁 🔒
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {locked.map(achievement => (
                  <AchievementBadge
                    key={achievement.id}
                    achievement={achievement}
                    unlocked={false}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
