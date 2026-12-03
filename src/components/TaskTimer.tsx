import { Play, Pause, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TaskTimerProps {
  formattedTime: string;
  isRunning: boolean;
  isCompleted: boolean;
  totalSeconds: number;
  onStart: () => void;
  onPause: () => void;
}

const formatTimeDisplay = (seconds: number) => {
  if (seconds < 60) return `${seconds}秒`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return mins > 0 ? `${hours}小时${mins}分` : `${hours}小时`;
  }
  return `${mins}分钟`;
};

export const TaskTimer = ({
  formattedTime,
  isRunning,
  isCompleted,
  totalSeconds,
  onStart,
  onPause,
}: TaskTimerProps) => {
  if (isCompleted && totalSeconds > 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-primary bg-primary/10 px-2 py-1 rounded-full">
        <Clock className="w-3 h-3" />
        <span>耗时 {formatTimeDisplay(totalSeconds)}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <div 
        className={cn(
          "font-mono text-xs px-2 py-1 rounded-md transition-colors",
          isRunning 
            ? "bg-primary/10 text-primary" 
            : "bg-muted text-muted-foreground"
        )}
      >
        {formattedTime}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={isRunning ? onPause : onStart}
      >
        {isRunning ? (
          <Pause className="w-3.5 h-3.5 text-primary" />
        ) : (
          <Play className="w-3.5 h-3.5 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
};
