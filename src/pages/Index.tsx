import { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { useTasks } from '@/hooks/useTasks';
import { useGamification } from '@/hooks/useGamification';
import { useAuth } from '@/hooks/useAuth';
import { useSoundContext } from '@/contexts/SoundContext';
import { TaskItem } from '@/components/TaskItem';
import { TaskDateGroup } from '@/components/TaskDateGroup';

import { PinnedHourBlock } from '@/components/PinnedHourBlock';
import { TaskFilters, FilterType, SortOrder } from '@/components/TaskFilters';
import { AddTaskForm } from '@/components/AddTaskForm';
import { AuthModal } from '@/components/AuthModal';
import { Confetti } from '@/components/Confetti';

import { PlayerStats } from '@/components/PlayerStats';
import { LevelProgress } from '@/components/LevelProgress';
import { AchievementsModal } from '@/components/AchievementsModal';
import { LevelUpAnimation } from '@/components/LevelUpAnimation';
import { PointsPopup } from '@/components/PointsPopup';
import { AchievementToast } from '@/components/AchievementToast';
import { EncouragementToast } from '@/components/EncouragementToast';
import { PomodoroModal } from '@/components/PomodoroModal';
import { StatsModal } from '@/components/StatsModal';
import { Target, Sparkles, Timer, BarChart3, Volume2, VolumeX } from 'lucide-react';
import { POINTS } from '@/types/gamification';
import { Button } from '@/components/ui/button';
import { Task } from '@/types/task';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { muted, toggleMute } = useSoundContext();
  const {
    tasks,
    loading: tasksLoading,
    addTask,
    deleteTask,
    toggleTask,
    toggleTaskExpanded,
    addSubTask,
    toggleSubTask,
    deleteSubTask,
    markConclusionRead,
    getTaskProgress,
  } = useTasks();

  const {
    stats,
    loading: statsLoading,
    currentLevel,
    nextLevel,
    progressToNextLevel,
    addPoints,
    levelUp,
    clearLevelUp,
    newAchievements,
    clearNewAchievements,
    pointsEarned,
    clearPointsEarned,
  } = useGamification();

  const [showConfetti, setShowConfetti] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [encouragement, setEncouragement] = useState<{ type: 'subtask' | 'maintask'; id: number } | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [pinnedTaskId, setPinnedTaskId] = useState<string | null>(null);
  
  // Track if initial load is complete to prevent animations on load
  const isFirstRenderRef = useRef(true);
  const prevCompletedRef = useRef<Map<string, boolean>>(new Map());
  const prevSubTasksRef = useRef<Map<string, Set<string>>>(new Map());
  const hasUserInteractedRef = useRef(false); // Track user interaction for sound

  // Track user interaction for sound playback
  useEffect(() => {
    const markInteracted = () => { hasUserInteractedRef.current = true; };
    document.addEventListener('click', markInteracted, { once: true });
    document.addEventListener('keydown', markInteracted, { once: true });
    document.addEventListener('touchstart', markInteracted, { once: true });
    return () => {
      document.removeEventListener('click', markInteracted);
      document.removeEventListener('keydown', markInteracted);
      document.removeEventListener('touchstart', markInteracted);
    };
  }, []);

  const { play } = useSoundContext();

  // State for confetti intensity
  const [confettiIntensity, setConfettiIntensity] = useState<'light' | 'normal' | 'heavy'>('normal');

  // Synchronize refs with current task state - runs BEFORE detection effect via useLayoutEffect
  // This ensures refs are always up-to-date for the NEXT render cycle
  useLayoutEffect(() => {
    if (tasksLoading) return;
    
    // On first render, just populate refs without triggering anything
    if (isFirstRenderRef.current) {
      tasks.forEach((task) => {
        const progress = getTaskProgress(task);
        prevCompletedRef.current.set(task.id, progress.isComplete);
        const completedSubTasks = new Set<string>();
        task.subTasks.forEach((st) => {
          if (st.completed) completedSubTasks.add(st.id);
        });
        prevSubTasksRef.current.set(task.id, completedSubTasks);
      });
      isFirstRenderRef.current = false;
    }
  }, [tasks, tasksLoading, getTaskProgress]);

  // Check for task/subtask completion to trigger animations (skip initial load)
  useEffect(() => {
    // Skip first render (refs not yet populated) or while loading
    if (isFirstRenderRef.current || tasksLoading) return;

    // Track encouragement to ensure only one is triggered per update
    let encouragementType: 'subtask' | 'maintask' | null = null;
    let shouldShowConfetti = false;
    let pointsToAdd = 0;
    let isMainTask = false;

    // Detect completions by comparing current state with refs
    for (const task of tasks) {
      const progress = getTaskProgress(task);
      const prevComplete = prevCompletedRef.current.get(task.id);
      const prevSubTasks = prevSubTasksRef.current.get(task.id);

      // For new tasks (not in refs yet), skip detection but add to refs
      if (prevComplete === undefined) {
        prevCompletedRef.current.set(task.id, progress.isComplete);
        const completedSubTasks = new Set<string>();
        task.subTasks.forEach((st) => {
          if (st.completed) completedSubTasks.add(st.id);
        });
        prevSubTasksRef.current.set(task.id, completedSubTasks);
        continue;
      }

      let subtaskJustCompleted = false;
      let mainTaskJustCompleted = false;

      // Check for newly completed subtasks
      if (prevSubTasks) {
        task.subTasks.forEach((st) => {
          if (st.completed && !prevSubTasks.has(st.id)) {
            subtaskJustCompleted = true;
          }
        });
      }

      // Check if main task just became complete
      if (progress.isComplete && !prevComplete) {
        mainTaskJustCompleted = true;
      }

      // Trigger animations only once (first detected completion wins)
      // Only play sounds if user has interacted with the page
      if (mainTaskJustCompleted && !encouragementType) {
        encouragementType = 'maintask';
        shouldShowConfetti = true;
        setConfettiIntensity('normal');
        pointsToAdd = POINTS.MAIN_TASK;
        isMainTask = true;
        if (hasUserInteractedRef.current) {
          play('task-complete');
        }
      } else if (subtaskJustCompleted && !encouragementType) {
        encouragementType = 'subtask';
        shouldShowConfetti = true;
        setConfettiIntensity('light');
        pointsToAdd = POINTS.SUB_TASK;
        if (hasUserInteractedRef.current) {
          play('subtask-complete');
        }
      }

      // Update refs for this task after detection
      prevCompletedRef.current.set(task.id, progress.isComplete);
      const completedSubTasks = new Set<string>();
      task.subTasks.forEach((st) => {
        if (st.completed) completedSubTasks.add(st.id);
      });
      prevSubTasksRef.current.set(task.id, completedSubTasks);
    }

    // Apply state updates outside the loop (single batch)
    if (encouragementType) {
      setEncouragement({ type: encouragementType, id: Date.now() });
      if (shouldShowConfetti) setShowConfetti(true);
      if (pointsToAdd > 0) addPoints(pointsToAdd, isMainTask);
    }
  }, [tasks, tasksLoading, getTaskProgress, addPoints, play]);

  const handleToggleSubTask = useCallback(
    (taskId: string, subTaskId: string) => {
      toggleSubTask(taskId, subTaskId);
    },
    [toggleSubTask]
  );

  const handlePomodoroComplete = useCallback(() => {
    addPoints(POINTS.POMODORO, false);
    setEncouragement({ type: 'subtask', id: Date.now() });
  }, [addPoints]);

  // Group tasks by date
  const groupTasksByDate = useCallback((taskList: Task[]): [string, Task[]][] => {
    const groups: Map<string, Task[]> = new Map();
    
    taskList.forEach(task => {
      const date = new Date(task.createdAt).toISOString().split('T')[0];
      const existing = groups.get(date) || [];
      groups.set(date, [...existing, task]);
    });
    
    return Array.from(groups.entries()).sort((a, b) => 
      b[0].localeCompare(a[0]) // Sort by date descending
    );
  }, []);

  // Sort tasks within a date group based on order preference
  const sortTasksByTime = useCallback((taskList: Task[], order: SortOrder): Task[] => {
    return [...taskList].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return order === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, []);

  // Filter tasks based on completion status
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const progress = getTaskProgress(task);
      if (filter === 'completed') return progress.isComplete;
      if (filter === 'incomplete') return !progress.isComplete;
      return true;
    });
  }, [tasks, filter, getTaskProgress]);

  const groupedTasks = useMemo(() => groupTasksByDate(filteredTasks), [filteredTasks, groupTasksByDate]);

  const completedCount = tasks.reduce((acc, task) => {
    const progress = getTaskProgress(task);
    return acc + (progress.isComplete ? 1 : 0);
  }, 0);

  // Handler for actions that require auth
  const requireAuth = useCallback((action: () => void) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    action();
  }, [user]);

  const handleAddTask = useCallback((title: string) => {
    requireAuth(() => addTask(title));
  }, [requireAuth, addTask]);

  // Handle pinning a task
  const handleTaskPinToggle = useCallback((taskId: string) => {
    if (pinnedTaskId === taskId) {
      setPinnedTaskId(null);
    } else {
      setPinnedTaskId(taskId);
    }
  }, [pinnedTaskId]);

  // Get pinned task
  const pinnedTask = useMemo(() => {
    if (!pinnedTaskId) return null;
    return tasks.find(t => t.id === pinnedTaskId) || null;
  }, [pinnedTaskId, tasks]);

  // Only show loading on initial auth check, not on data loading
  // This allows the page to render immediately with cached/empty state
  const isInitialAuthLoading = authLoading && !user;

  if (isInitialAuthLoading) {
    return (
      <div className="min-h-screen warm-gradient flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/20 flex items-center justify-center animate-pulse">
            <Target className="w-8 h-8 text-primary" />
          </div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen warm-gradient">
      <Confetti active={showConfetti} intensity={confettiIntensity} onComplete={() => setShowConfetti(false)} />
      
      <LevelUpAnimation level={levelUp} onComplete={clearLevelUp} />
      <PointsPopup points={pointsEarned} onComplete={clearPointsEarned} />
      <AchievementToast achievementIds={newAchievements} onComplete={clearNewAchievements} />
      <EncouragementToast 
        trigger={encouragement} 
        streak={stats.streak}
        onComplete={() => setEncouragement(null)} 
      />
      <AchievementsModal
        open={achievementsOpen}
        onOpenChange={setAchievementsOpen}
        unlockedAchievements={stats.achievements}
        newAchievements={newAchievements}
      />
      <PomodoroModal 
        open={pomodoroOpen} 
        onOpenChange={setPomodoroOpen}
        onPomodoroComplete={handlePomodoroComplete}
      />
      <StatsModal open={statsOpen} onOpenChange={setStatsOpen} />
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />

      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center soft-shadow">
                <Target className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
                  MiniWin
                  <Sparkles className="w-4 h-4 text-primary animate-glow" />
                </h1>
                <p className="text-sm text-muted-foreground">每一小步，都是胜利 ✨</p>
              </div>
            </div>

            {/* Player Stats & Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleMute}
                className="text-muted-foreground hover:text-primary"
                title={muted ? "开启音效" : "静音"}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => requireAuth(() => setPomodoroOpen(true))}
                className="text-muted-foreground hover:text-primary"
                title="番茄钟"
              >
                <Timer className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => requireAuth(() => setStatsOpen(true))}
                className="text-muted-foreground hover:text-primary"
                title="数据统计"
              >
                <BarChart3 className="w-4 h-4" />
              </Button>
              {user && (
                <PlayerStats
                  stats={stats}
                  currentLevel={currentLevel}
                  progressToNextLevel={progressToNextLevel}
                  onOpenAchievements={() => setAchievementsOpen(true)}
                />
              )}
              {/* 本地版：没有登录/退出概念，按钮已移除 */}
            </div>
          </div>

          {/* Level Progress Bar - only show when logged in */}
          {user && (
            <div className="mt-4">
              <LevelProgress
                currentLevel={currentLevel}
                nextLevel={nextLevel}
                progress={progressToNextLevel}
                points={stats.points}
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Stats */}
        {tasks.length > 0 && (
          <div className="mb-6 flex gap-4 text-sm text-muted-foreground bg-card/60 rounded-2xl px-4 py-3 soft-shadow">
            <span className="flex items-center gap-1">
              📋 {tasks.length} 个目标
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              ✅ {completedCount} 个已完成
            </span>
          </div>
        )}

        {/* Task List */}
        <div className="space-y-4">
          <AddTaskForm onAdd={handleAddTask} />

          {/* Filters - below AddTaskForm */}
          {tasks.length > 0 && (
            <TaskFilters
              filter={filter}
              onFilterChange={setFilter}
              sortOrder={sortOrder}
              onSortOrderChange={setSortOrder}
            />
          )}

          {tasks.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary/20 to-accent flex items-center justify-center animate-float">
                <Target className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                准备好开始了吗？ 🌟
              </h3>
              <p className="text-muted-foreground max-w-sm mx-auto leading-relaxed">
                添加一个让你感到害怕的大目标，<br />
                然后把它拆成容易执行的小步骤。<br />
                <span className="text-primary font-medium">最难的一步，就是开始！</span>
              </p>
            </div>
          ) : (
            <>
              {/* Pinned Task - Always at top */}
              {pinnedTask && (
                <PinnedHourBlock>
                  <TaskItem
                    task={pinnedTask}
                    progress={getTaskProgress(pinnedTask)}
                    onToggleExpanded={() => toggleTaskExpanded(pinnedTask.id)}
                    onToggleTask={() => toggleTask(pinnedTask.id)}
                    onDelete={() => deleteTask(pinnedTask.id)}
                    onAddSubTask={(title) => addSubTask(pinnedTask.id, title)}
                    onToggleSubTask={(subTaskId) => handleToggleSubTask(pinnedTask.id, subTaskId)}
                    onDeleteSubTask={(subTaskId) => deleteSubTask(pinnedTask.id, subTaskId)}
                    onMarkConclusionRead={() => markConclusionRead(pinnedTask.id)}
                    isPinned={true}
                    onPinToggle={() => setPinnedTaskId(null)}
                  />
                </PinnedHourBlock>
              )}

              {groupedTasks.map(([dateStr, dateTasks]) => (
                <div key={dateStr} className="space-y-3">
                  <TaskDateGroup 
                    dateStr={dateStr} 
                    tasks={dateTasks} 
                    getTaskProgress={getTaskProgress}
                  />
                  {/* Tasks sorted by time */}
                  <div className="space-y-2">
                    {sortTasksByTime(dateTasks, sortOrder)
                      .filter(task => task.id !== pinnedTaskId)
                      .map((task) => (
                        <TaskItem
                          key={task.id}
                          task={task}
                          progress={getTaskProgress(task)}
                          onToggleExpanded={() => toggleTaskExpanded(task.id)}
                          onToggleTask={() => toggleTask(task.id)}
                          onDelete={() => deleteTask(task.id)}
                          onAddSubTask={(title) => addSubTask(task.id, title)}
                          onToggleSubTask={(subTaskId) => handleToggleSubTask(task.id, subTaskId)}
                          onDeleteSubTask={(subTaskId) => deleteSubTask(task.id, subTaskId)}
                          onMarkConclusionRead={() => markConclusionRead(task.id)}
                          isPinned={false}
                          onPinToggle={() => handleTaskPinToggle(task.id)}
                        />
                      ))}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Encouraging Footer */}
        <div className="mt-12 text-center py-8">
          <p className="text-sm text-muted-foreground">
            💪 你做得很棒！继续保持！
          </p>
        </div>
      </main>
    </div>
  );
};

export default Index;
