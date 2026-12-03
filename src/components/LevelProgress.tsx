import { Level } from '@/types/gamification';

interface LevelProgressProps {
  currentLevel: Level;
  nextLevel: Level | null;
  progress: number;
  points: number;
}

export const LevelProgress = ({
  currentLevel,
  nextLevel,
  progress,
  points,
}: LevelProgressProps) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1">
          <span className="text-lg">{currentLevel.icon}</span>
          <span className="text-xs text-muted-foreground">Lv.{currentLevel.level}</span>
        </div>
        {nextLevel && (
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">Lv.{nextLevel.level}</span>
            <span className="text-lg">{nextLevel.icon}</span>
          </div>
        )}
      </div>
      
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500 ease-out rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
      
      {nextLevel && (
        <p className="text-xs text-muted-foreground mt-1 text-center">
          还需 {nextLevel.minPoints - points} 积分升级
        </p>
      )}
    </div>
  );
};
