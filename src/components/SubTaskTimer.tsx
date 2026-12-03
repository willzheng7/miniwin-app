import { Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SubTaskTimerProps {
  formattedTime: string;
  formattedMinutes: string;
  isRunning: boolean;
  isCompleted: boolean;
  totalSeconds: number;
  onStart: () => void;
  onPause: () => void;
}

export const SubTaskTimer = ({
  formattedTime,
  formattedMinutes,
  isRunning,
  isCompleted,
  totalSeconds,
  onStart,
  onPause,
}: SubTaskTimerProps) => {
  // Don't show timer controls for completed subtasks, only show elapsed time if any
  if (isCompleted) {
    if (totalSeconds > 0) {
      return (
        <span className="text-xs text-foreground/70 font-mono whitespace-nowrap rounded bg-secondary px-1.5 py-0.5">
          用时 {formattedMinutes}
        </span>
      );
    }
    return null;
  }

  return (
    <div className="flex items-center gap-1.5">
      {/* Time display - only show when running or has time */}
      {(isRunning || totalSeconds > 0) && (
        <span
          className={cn(
            'text-xs font-mono tabular-nums transition-colors',
            isRunning ? 'text-primary' : 'text-muted-foreground'
          )}
        >
          {formattedTime}
        </span>
      )}

      {/* Play/Pause button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (isRunning) {
            onPause();
          } else {
            onStart();
          }
        }}
        className={cn(
          'flex items-center justify-center w-5 h-5 rounded-full transition-all duration-200',
          'opacity-0 group-hover:opacity-100',
          isRunning && 'opacity-100',
          isRunning
            ? 'bg-primary/20 hover:bg-primary/30 text-primary'
            : 'bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground'
        )}
      >
        {isRunning ? (
          <Pause className="w-2.5 h-2.5" />
        ) : (
          <Play className="w-2.5 h-2.5 ml-0.5" />
        )}
      </button>
    </div>
  );
};
