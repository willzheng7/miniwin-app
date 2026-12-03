import { useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { usePomodoro, PomodoroPhase } from '@/hooks/usePomodoro';
import { useSoundContext } from '@/contexts/SoundContext';
import { Play, Pause, RotateCcw, SkipForward, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PomodoroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPomodoroComplete?: () => void;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const getPhaseLabel = (phase: PomodoroPhase) => {
  switch (phase) {
    case 'work':
      return '专注中';
    case 'shortBreak':
      return '短休息';
    case 'longBreak':
      return '长休息';
    default:
      return '准备开始';
  }
};

const getPhaseColor = (phase: PomodoroPhase) => {
  switch (phase) {
    case 'work':
      return 'text-primary';
    case 'shortBreak':
      return 'text-green-500';
    case 'longBreak':
      return 'text-blue-500';
    default:
      return 'text-muted-foreground';
  }
};

export const PomodoroModal = ({ open, onOpenChange, onPomodoroComplete }: PomodoroModalProps) => {
  const {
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
  } = usePomodoro(onPomodoroComplete);

  const { play } = useSoundContext();
  const prevPhaseRef = useRef<PomodoroPhase>(phase);
  const wasRunningRef = useRef(false);

  // Play sound when phase changes (timer ends)
  useEffect(() => {
    if (prevPhaseRef.current !== phase && prevPhaseRef.current !== 'idle') {
      play('pomodoro-end');
    }
    prevPhaseRef.current = phase;
  }, [phase, play]);

  // Play sound when timer starts
  useEffect(() => {
    if (isRunning && !wasRunningRef.current && phase === 'work') {
      play('pomodoro-start');
    }
    wasRunningRef.current = isRunning;
  }, [isRunning, phase, play]);

  const totalTime = phase === 'work' 
    ? settings.workMinutes * 60 
    : phase === 'shortBreak' 
      ? settings.shortBreakMinutes * 60 
      : phase === 'longBreak'
        ? settings.longBreakMinutes * 60
        : settings.workMinutes * 60;

  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Timer className="w-5 h-5 text-primary" />
            🍅 番茄钟
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-6">
          {/* Phase Label */}
          <p className={cn('text-lg font-medium mb-4', getPhaseColor(phase))}>
            {getPhaseLabel(phase)}
          </p>

          {/* Timer Circle */}
          <div className="relative w-48 h-48 mb-6">
            {/* Background circle */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="8"
              />
              <circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke={phase === 'work' ? 'hsl(var(--primary))' : phase === 'shortBreak' ? 'hsl(145, 63%, 50%)' : 'hsl(200, 85%, 60%)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 88}
                strokeDashoffset={2 * Math.PI * 88 * (1 - progress / 100)}
                className="transition-all duration-1000"
              />
            </svg>
            
            {/* Time display */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-4xl font-bold font-mono">{formatTime(timeLeft)}</span>
            </div>
          </div>

          {/* Pomodoro indicators */}
          <div className="flex gap-2 mb-6">
            {Array.from({ length: settings.pomodorosUntilLongBreak }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-3 h-3 rounded-full transition-colors',
                  i < (completedPomodoros % settings.pomodorosUntilLongBreak)
                    ? 'bg-primary'
                    : 'bg-muted'
                )}
              />
            ))}
          </div>

          {/* Controls */}
          <div className="flex gap-3 mb-6">
            {!isRunning ? (
              <Button onClick={start} size="lg" className="gap-2">
                <Play className="w-5 h-5" />
                {phase === 'idle' ? '开始' : '继续'}
              </Button>
            ) : (
              <Button onClick={pause} size="lg" variant="secondary" className="gap-2">
                <Pause className="w-5 h-5" />
                暂停
              </Button>
            )}
            
            <Button onClick={reset} size="icon" variant="outline">
              <RotateCcw className="w-4 h-4" />
            </Button>
            
            {phase !== 'idle' && (
              <Button onClick={skip} size="icon" variant="outline">
                <SkipForward className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Stats */}
          <div className="text-center text-sm text-muted-foreground">
            <p>今日完成: {todayPomodoros} 个番茄 🍅</p>
            <p className="mt-1">本轮已完成: {completedPomodoros} 个</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
