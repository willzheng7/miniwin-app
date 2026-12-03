import { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2, Sparkles, Target, Copy, Check } from 'lucide-react';
import { Task } from '@/types/task';
import { SubTaskItem } from './SubTaskItem';
import { TaskTimer } from './TaskTimer';
import { useTaskTimer } from '@/hooks/useTaskTimer';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';

interface TaskItemProps {
  task: Task;
  progress: { total: number; completed: number; isComplete: boolean };
  onToggleExpanded: () => void;
  onToggleTask: () => void;
  onDelete: () => void;
  onAddSubTask: (title: string) => void;
  onToggleSubTask: (subTaskId: string) => void;
  onDeleteSubTask: (subTaskId: string) => void;
  onMarkConclusionRead?: () => void;
  isPinned?: boolean;
  onPinToggle?: () => void;
}

export const TaskItem = ({
  task,
  progress,
  onToggleExpanded,
  onToggleTask,
  onDelete,
  onAddSubTask,
  onToggleSubTask,
  onDeleteSubTask,
  onMarkConclusionRead,
  isPinned,
  onPinToggle,
}: TaskItemProps) => {
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [isAddingSubTask, setIsAddingSubTask] = useState(false);
  const [completedTime, setCompletedTime] = useState<number>(0);
  const [flowPulseTargetId, setFlowPulseTargetId] = useState<string | null>(null);
  const flowPulseTimeoutRef = useRef<number | null>(null);
  const [liveSubTaskTimes, setLiveSubTaskTimes] = useState<Record<string, number>>({});
  
  const { isRunning, totalSeconds, formattedTime, start, pause, stop } = useTaskTimer(task.id);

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
  // Stop timer when task is completed
  useEffect(() => {
    if (progress.isComplete && isRunning) {
      stop().then((finalTime) => {
        if (finalTime) setCompletedTime(finalTime);
      });
    }
  }, [progress.isComplete, isRunning, stop]);

  // Track completed time for display
  useEffect(() => {
    if (progress.isComplete && totalSeconds > 0) {
      setCompletedTime(totalSeconds);
    }
  }, [progress.isComplete, totalSeconds]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (flowPulseTimeoutRef.current) {
        window.clearTimeout(flowPulseTimeoutRef.current);
      }
    };
  }, []);

  // 复制一段提示词：告诉 Claude CLI 当前在做哪条主任务、怎么往下面记进度
  const [copied, setCopied] = useState(false);
  const handleCopyForClaude = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const id = task.id;
    const text = [
      `【MiniWin 目标】${task.title}`,
      `目标 id：${id}`,
      '本会话就是在做这个目标，不要新建目标：',
      `- 我每提出一条新的跟进要求，动手前先：~/.claude/bin/miniwin step ${id} "一句话概括要做的事"（自动开始计时，输出这一步的 id；要短，不照抄我的原话，不记你的执行步骤），然后直接开始做`,
      '- 这一小步做完：~/.claude/bin/miniwin done <一小步id> "一句话结论"（停表、打勾）',
      `- 每一轮做完：~/.claude/bin/miniwin conclude ${id} "当前的整体结论（没做完的事项也写明）"，每轮重写`,
      '- 目标本身的完成勾由我自己点，不要替我勾。',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const handleAddSubTask = () => {
    if (newSubTaskTitle.trim()) {
      onAddSubTask(newSubTaskTitle.trim());
      setNewSubTaskTitle('');
      setIsAddingSubTask(false);
    }
  };

  // Handle subtask toggle with flow pulse animation
  // Timing: Confetti (1.2s) + Wait (2s) = 3.2s delay before flow pulse
  const handleToggleSubTask = useCallback((subTaskId: string) => {
    const subTask = task.subTasks.find(st => st.id === subTaskId);
    
    // Only trigger flow pulse when completing (not uncompleting)
    if (subTask && !subTask.completed) {
      // Find the next incomplete subtask after the one being completed
      const currentIndex = task.subTasks.findIndex(st => st.id === subTaskId);
      const nextIncomplete = task.subTasks.find((st, idx) => 
        idx > currentIndex && !st.completed
      );
      
      // Clear any existing timeout
      if (flowPulseTimeoutRef.current) {
        window.clearTimeout(flowPulseTimeoutRef.current);
      }
      
      if (nextIncomplete) {
        // Delay 3.2s: Confetti animation (1.2s) + pause (2s)
        flowPulseTimeoutRef.current = window.setTimeout(() => {
          setFlowPulseTargetId(nextIncomplete.id);
          
          // Clear flow pulse after 3 seconds
          flowPulseTimeoutRef.current = window.setTimeout(() => {
            setFlowPulseTargetId(null);
          }, 3000);
        }, 3200);
      }
    }
    
    onToggleSubTask(subTaskId);
  }, [task.subTasks, onToggleSubTask]);

  // Handle subtask time updates for aggregation
  const handleSubTaskTimeUpdate = useCallback((subtaskId: string, seconds: number) => {
    setLiveSubTaskTimes(prev => ({ ...prev, [subtaskId]: seconds }));
  }, []);

  // Calculate aggregated time from all subtasks
  const subTasksTotalSeconds = Object.values(liveSubTaskTimes).reduce((a, b) => a + b, 0);
  const aggregatedTotalSeconds = totalSeconds + subTasksTotalSeconds;

  const progressPercent = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;

  return (
    <div
      className={cn(
        'group bg-card border border-border rounded-2xl overflow-hidden transition-all duration-300',
        'hover:soft-shadow-lg soft-shadow',
        progress.isComplete && 'ring-2 ring-primary/30 bg-gradient-to-br from-card to-accent/30'
      )}
    >
      {/* Task Header */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <button
            onClick={onToggleExpanded}
            className="mt-1 p-1 hover:bg-secondary rounded transition-colors"
          >
            {task.expanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            )}
          </button>

          <Checkbox
            checked={task.completed}
            onCheckedChange={onToggleTask}
            className="mt-1 h-5 w-5 border-2 border-primary/60 rounded-md
                       data-[state=checked]:bg-primary data-[state=checked]:border-primary
                       hover:ring-2 hover:ring-primary/20 hover:ring-offset-1
                       transition-all duration-200"
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                className={cn(
                  'font-medium text-foreground',
                  task.completed && 'line-through text-muted-foreground'
                )}
              >
                {task.title}
              </h3>
              {progress.isComplete && (
                <Sparkles className="w-4 h-4 text-primary animate-pulse" />
              )}
              
              {/* Flow Button */}
              {onPinToggle && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPinToggle();
                  }}
                  className={cn(
                    "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
                    isPinned 
                      ? "text-xs text-muted-foreground hover:text-foreground h-7 px-2"
                      : "text-xs bg-gradient-to-r from-primary/20 to-accent/20 hover:from-primary/30 hover:to-accent/30 border border-primary/30 h-7 px-2"
                  )}
                >
                {isPinned ? (
                    '取消置顶'
                  ) : (
                    <>
                      <Target className="w-3 h-3 mr-1" />
                      置顶
                    </>
                  )}
                </Button>
              )}
              
              {/* 复制给 Claude CLI：贴进会话后，它就把工作记在这条主任务下 */}
              <button
                onClick={handleCopyForClaude}
                title="复制给 Claude CLI"
                className={cn(
                  'flex items-center gap-1 h-7 px-2 rounded-md text-xs transition-colors',
                  copied
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? '已复制' : 'Claude'}
              </button>

              {/* Task Timer */}
              <div className="ml-auto">
                <TaskTimer
                  formattedTime={formattedTime}
                  isRunning={isRunning}
                  isCompleted={progress.isComplete}
                  totalSeconds={(completedTime || totalSeconds) + subTasksTotalSeconds}
                  onStart={start}
                  onPause={pause}
                />
              </div>
            </div>

            {/* Timestamp display */}
            <div className="text-xs text-muted-foreground mt-1">
              添加于 {formatTimestamp(task.createdAt)}
              {task.completedAt && (
                <span> · 完成于 {formatTimestamp(task.completedAt)}</span>
              )}
            </div>

            {/* 结论：Claude CLI 做完后写回来的；主任务的完成勾留给用户自己点 */}
            {task.conclusion && (
              <div
                className={cn(
                  'mt-2 rounded-lg border px-3 py-2',
                  task.conclusionRead
                    ? 'border-border bg-secondary/30'
                    : 'border-primary/40 bg-primary/5'
                )}
              >
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className={task.conclusionRead ? 'text-muted-foreground' : 'text-primary'}>
                    结论
                  </span>
                  {task.conclusionRead ? (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Check className="w-3 h-3" />
                      已读
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkConclusionRead?.();
                      }}
                      title="点一下标为已读"
                      className="flex items-center gap-1.5 rounded-full bg-primary px-2 py-0.5 text-primary-foreground hover:opacity-90 transition-opacity"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground animate-pulse" />
                      未读 · 点我标为已读
                    </button>
                  )}
                </div>
                <p
                  className={cn(
                    'mt-1 text-sm whitespace-pre-wrap break-words',
                    task.conclusionRead ? 'text-muted-foreground' : 'text-foreground'
                  )}
                >
                  {task.conclusion}
                </p>
              </div>
            )}

            {/* Progress Bar */}
            {progress.total > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <Progress 
                  value={progressPercent} 
                  className="flex-1 h-1.5"
                />
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {progress.completed}/{progress.total}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onDelete}
            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors group"
          >
            <Trash2 className="w-4 h-4 text-muted-foreground group-hover:text-destructive" />
          </button>
        </div>
      </div>

      {/* Subtasks Section */}
      {task.expanded && (
        <div className="px-4 pb-4 border-t border-border/50">
          <div className="mt-3 ml-8 space-y-1">
            {task.subTasks.map((subTask) => (
              <SubTaskItem
                key={subTask.id}
                subTask={subTask}
                taskId={task.id}
                isNextUp={subTask.id === flowPulseTargetId}
                showFlowPulse={flowPulseTargetId !== null}
                onToggle={() => handleToggleSubTask(subTask.id)}
                onDelete={() => onDeleteSubTask(subTask.id)}
                onTimeUpdate={handleSubTaskTimeUpdate}
              />
            ))}

            {/* Add Subtask */}
            {isAddingSubTask ? (
              <div className="flex gap-2 mt-2">
                <Input
                  value={newSubTaskTitle}
                  onChange={(e) => setNewSubTaskTitle(e.target.value)}
                  placeholder="输入一小步..."
                  className="flex-1 h-9 text-sm"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddSubTask();
                    if (e.key === 'Escape') {
                      setIsAddingSubTask(false);
                      setNewSubTaskTitle('');
                    }
                  }}
                />
                <Button size="sm" onClick={handleAddSubTask}>
                  添加
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsAddingSubTask(false);
                    setNewSubTaskTitle('');
                  }}
                >
                  取消
                </Button>
              </div>
            ) : (
              <button
                onClick={() => setIsAddingSubTask(true)}
                className="flex items-center gap-2 py-2 px-3 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors w-full"
              >
                <Plus className="w-4 h-4" />
                添加一小步
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
