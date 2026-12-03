import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SubTask } from '@/types/task';
import { cn } from '@/lib/utils';
import { getRandomFlowPulseEncouragement, Encouragement } from '@/data/encouragements';
import { useSoundContext } from '@/contexts/SoundContext';
import { useSubTaskTimer } from '@/hooks/useSubTaskTimer';
import { SubTaskTimer } from './SubTaskTimer';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SubTaskItemProps {
  subTask: SubTask;
  taskId: string;
  isNextUp?: boolean;
  showFlowPulse?: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onTimeUpdate?: (subtaskId: string, seconds: number) => void;
}

export const SubTaskItem = ({ 
  subTask, 
  taskId,
  isNextUp = false, 
  showFlowPulse = false, 
  onToggle, 
  onDelete,
  onTimeUpdate
}: SubTaskItemProps) => {
  const { play } = useSoundContext();
  const [encouragement, setEncouragement] = useState<Encouragement | null>(null);
  
  const { 
    isRunning, 
    totalSeconds, 
    formattedTime, 
    formattedMinutes, 
    start, 
    pause, 
    stop 
  } = useSubTaskTimer(subTask.id, taskId);

  // Format timestamp for display
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }) + 
           ' ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  // Stop timer when subtask is completed
  useEffect(() => {
    if (subTask.completed && isRunning) {
      stop();
    }
  }, [subTask.completed, isRunning, stop]);

  // 已完成的一小步：计时器停表后会清零，用时以落库的 time_seconds 为准
  const shownSeconds = subTask.completed
    ? Math.max(totalSeconds, subTask.totalTimeSeconds || 0)
    : totalSeconds;
  const shownDuration =
    shownSeconds < 60
      ? `${shownSeconds}秒`
      : shownSeconds < 3600
        ? `${Math.floor(shownSeconds / 60)}分${shownSeconds % 60}秒`
        : `${Math.floor(shownSeconds / 3600)}小时${Math.floor((shownSeconds % 3600) / 60)}分${shownSeconds % 60}秒`;

  // Report time updates to parent for aggregation
  useEffect(() => {
    if (onTimeUpdate) {
      onTimeUpdate(subTask.id, shownSeconds);
    }
  }, [subTask.id, shownSeconds, onTimeUpdate]);

  // Generate random encouragement and play sound when flow pulse starts
  useEffect(() => {
    if (showFlowPulse && isNextUp) {
      setEncouragement(getRandomFlowPulseEncouragement());
      play('flow-pulse');
    } else {
      setEncouragement(null);
    }
  }, [showFlowPulse, isNextUp, play]);

  const shouldAnimate = isNextUp && showFlowPulse;

  return (
    <div className="relative">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.div
              className={cn(
                'group flex items-start gap-3 py-2 px-3 rounded-lg transition-colors duration-200',
                'hover:bg-secondary/50',
                subTask.completed && 'opacity-60'
              )}
              animate={shouldAnimate ? {
                boxShadow: [
                  '0 0 0 0 hsl(var(--primary) / 0)',
                  '0 0 0 6px hsl(var(--primary) / 0.2)',
                  '0 0 0 0 hsl(var(--primary) / 0)',
                ],
                scale: [1, 1.02, 1],
              } : {
                boxShadow: '0 0 0 0 hsl(var(--primary) / 0)',
                scale: 1,
              }}
              transition={shouldAnimate ? {
                duration: 0.7,
                repeat: 3,
                ease: 'easeInOut',
              } : {
                duration: 0.2,
              }}
            >
              <button
                onClick={onToggle}
                className={cn(
                  'flex-shrink-0 mt-0.5 w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center transition-all duration-200',
                  subTask.completed
                    ? 'bg-success/80 border-success/80'
                    : 'border-muted-foreground/30 hover:border-muted-foreground/50'
                )}
              >
                {subTask.completed && <Check className="w-2.5 h-2.5 text-success-foreground" />}
              </button>

              <div className="flex-1 min-w-0">
                <span
                  className={cn(
                    'text-sm transition-all duration-200',
                    subTask.completed && 'line-through text-muted-foreground'
                  )}
                >
                  {subTask.title}
                </span>
                {/* 这一步的结论（Claude CLI 做完后写的） */}
                {subTask.conclusion && (
                  <p className="mt-0.5 text-xs text-muted-foreground whitespace-pre-wrap break-words">
                    → {subTask.conclusion}
                  </p>
                )}
              </div>

              {/* Subtask Timer */}
              <SubTaskTimer
                formattedTime={formattedTime}
                formattedMinutes={subTask.completed ? shownDuration : formattedMinutes}
                isRunning={isRunning}
                isCompleted={subTask.completed}
                totalSeconds={shownSeconds}
                onStart={start}
                onPause={pause}
              />

              <button
                onClick={onDelete}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded transition-all duration-200"
              >
                <X className="w-4 h-4 text-muted-foreground hover:text-destructive" />
              </button>
            </motion.div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            <div>添加于 {formatTimestamp(subTask.createdAt)}</div>
            {subTask.completedAt && (
              <div>完成于 {formatTimestamp(subTask.completedAt)}</div>
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Encouragement bubble */}
      <AnimatePresence>
        {shouldAnimate && encouragement && (
          <motion.div
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-[calc(100%+8px)] z-10"
            initial={{ opacity: 0, x: -10, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -10, scale: 0.8 }}
            transition={{ 
              duration: 0.3, 
              delay: 0.3,
              ease: [0.34, 1.56, 0.64, 1]
            }}
          >
            <div className="bg-primary/90 backdrop-blur-sm text-primary-foreground px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shadow-lg flex items-center gap-1.5">
              <span>{encouragement.emoji}</span>
              <span>{encouragement.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
