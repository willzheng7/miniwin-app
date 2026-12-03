import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { Task } from '@/types/task';

interface TaskDateGroupProps {
  dateStr: string;
  tasks: Task[];
  getTaskProgress: (task: Task) => { total: number; completed: number; isComplete: boolean };
}

const formatDateHeader = (dateStr: string) => {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const todayStr = today.toISOString().split('T')[0];
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  
  if (dateStr === todayStr) {
    return '今天';
  } else if (dateStr === yesterdayStr) {
    return '昨天';
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

const formatDuration = (totalSeconds: number): string => {
  if (totalSeconds === 0) return '';
  
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  
  if (hours > 0) {
    return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`;
  }
  return `${minutes}分钟`;
};

export const TaskDateGroup = ({ dateStr, tasks, getTaskProgress }: TaskDateGroupProps) => {
  const completedCount = tasks.filter(task => getTaskProgress(task).isComplete).length;
  const totalCount = tasks.length;
  
  const totalTimeSeconds = tasks.reduce((acc, task) => {
    return acc + (task.totalTimeSeconds || 0);
  }, 0);
  
  const durationText = formatDuration(totalTimeSeconds);
  
  return (
    <div className="flex items-center gap-3 py-2 mb-2">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Calendar className="w-4 h-4" />
        <span className="font-medium text-foreground">{formatDateHeader(dateStr)}</span>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          {completedCount}/{totalCount} 完成
        </span>
        {durationText && (
          <>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {durationText}
            </span>
          </>
        )}
      </div>
    </div>
  );
};
