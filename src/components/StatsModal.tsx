import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useStats } from '@/hooks/useStats';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BarChart3, Flame, Trophy, Clock, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface StatsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatMinutes = (minutes: number) => {
  if (minutes < 60) return `${minutes}分钟`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}小时${mins}分` : `${hours}小时`;
};

export const StatsModal = ({ open, onOpenChange }: StatsModalProps) => {
  const { dailyStats, overview, loading, fetchStats } = useStats();
  const [period, setPeriod] = useState<7 | 30>(7);

  const handlePeriodChange = (newPeriod: 7 | 30) => {
    setPeriod(newPeriod);
    fetchStats(newPeriod);
  };

  const chartData = dailyStats.map((day) => ({
    date: format(parseISO(day.date), 'MM/dd', { locale: zhCN }),
    完成任务: day.tasksCompleted + day.subtasksCompleted,
    专注时长: day.focusMinutes,
  }));

  const weeklyFocusMinutes = dailyStats.reduce((acc, day) => acc + day.focusMinutes, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            📊 数据统计
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center text-muted-foreground">加载中...</div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Period Toggle */}
            <div className="flex gap-2 justify-center">
              <Button
                variant={period === 7 ? 'default' : 'outline'}
                size="sm"
                onClick={() => handlePeriodChange(7)}
              >
                最近7天
              </Button>
              <Button
                variant={period === 30 ? 'default' : 'outline'}
                size="sm"
                onClick={() => handlePeriodChange(30)}
              >
                最近30天
              </Button>
            </div>

            {/* Chart */}
            <div className="bg-muted/30 rounded-xl p-4">
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                任务完成趋势
              </h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip 
                      contentStyle={{
                        background: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar dataKey="完成任务" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.完成任务 > 0 ? 'hsl(var(--primary))' : 'hsl(var(--muted))'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Focus Time */}
            <div className="bg-muted/30 rounded-xl p-4">
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                🍅 专注时长
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">
                    {formatMinutes(dailyStats[dailyStats.length - 1]?.focusMinutes || 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">今日</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">
                    {formatMinutes(weeklyFocusMinutes)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {period === 7 ? '本周' : '本月'}
                  </p>
                </div>
              </div>
            </div>

            {/* Streak */}
            <div className="bg-muted/30 rounded-xl p-4">
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Flame className="w-4 h-4" />
                🔥 连续天数
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-500">
                    {overview.currentStreak}天
                  </p>
                  <p className="text-xs text-muted-foreground">当前连续</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-500">
                    {overview.maxStreak}天
                  </p>
                  <p className="text-xs text-muted-foreground">最长记录</p>
                </div>
              </div>
            </div>

            {/* Achievements */}
            <div className="bg-muted/30 rounded-xl p-4">
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                🏆 成就进度
              </h3>
              <div className="space-y-2">
                <Progress 
                  value={(overview.achievementsUnlocked / overview.totalAchievements) * 100} 
                  className="h-3"
                />
                <p className="text-center text-sm text-muted-foreground">
                  {overview.achievementsUnlocked} / {overview.totalAchievements} 已解锁
                </p>
              </div>
            </div>

            {/* Total Stats */}
            <div className="grid grid-cols-2 gap-3 text-center text-sm">
              <div className="bg-muted/30 rounded-lg p-3">
                <p className="text-lg font-bold">{overview.totalTasks}</p>
                <p className="text-xs text-muted-foreground">总目标达成</p>
              </div>
              <div className="bg-muted/30 rounded-lg p-3">
                <p className="text-lg font-bold">{overview.totalSubtasks}</p>
                <p className="text-xs text-muted-foreground">总小步完成</p>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
