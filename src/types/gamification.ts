export interface PlayerStats {
  points: number;
  level: number;
  streak: number;
  lastActiveDate: string | null;
  totalTasksCompleted: number;
  totalSubTasksCompleted: number;
  achievements: string[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: (stats: PlayerStats) => boolean;
}

export interface Level {
  level: number;
  name: string;
  minPoints: number;
  maxPoints: number;
  icon: string;
}

// Predefined milestone levels
export const MILESTONE_LEVELS: Level[] = [
  { level: 1, name: '新手启程', minPoints: 0, maxPoints: 99, icon: '🌱' },
  { level: 2, name: '初见成效', minPoints: 100, maxPoints: 299, icon: '🌿' },
  { level: 3, name: '稳步前行', minPoints: 300, maxPoints: 599, icon: '🌳' },
  { level: 4, name: '渐入佳境', minPoints: 600, maxPoints: 999, icon: '🌸' },
  { level: 5, name: '炉火纯青', minPoints: 1000, maxPoints: 1499, icon: '🔥' },
  { level: 6, name: '登峰造极', minPoints: 1500, maxPoints: 2499, icon: '⭐' },
];

// Dynamic level generation for levels beyond 6
const POINTS_PER_LEVEL_AFTER_6 = 1000;
const LEGENDARY_ICONS = ['🌟', '💫', '✨', '🎇', '🌠'];

export const getLevelFromPoints = (points: number): Level => {
  // Check milestone levels first
  for (let i = MILESTONE_LEVELS.length - 1; i >= 0; i--) {
    if (points >= MILESTONE_LEVELS[i].minPoints && points <= MILESTONE_LEVELS[i].maxPoints) {
      return MILESTONE_LEVELS[i];
    }
  }
  
  // Calculate dynamic level for points beyond level 6
  const pointsBeyondLv6 = points - 2500;
  const levelsAbove6 = Math.floor(pointsBeyondLv6 / POINTS_PER_LEVEL_AFTER_6);
  const dynamicLevel = 7 + levelsAbove6;
  const minPoints = 2500 + levelsAbove6 * POINTS_PER_LEVEL_AFTER_6;
  const maxPoints = minPoints + POINTS_PER_LEVEL_AFTER_6 - 1;
  const iconIndex = levelsAbove6 % LEGENDARY_ICONS.length;
  
  return {
    level: dynamicLevel,
    name: `传奇 Lv.${dynamicLevel}`,
    minPoints,
    maxPoints,
    icon: LEGENDARY_ICONS[iconIndex],
  };
};

export const getNextLevel = (currentLevel: Level): Level | null => {
  // For milestone levels, return next milestone
  const milestoneIndex = MILESTONE_LEVELS.findIndex(l => l.level === currentLevel.level);
  if (milestoneIndex >= 0 && milestoneIndex < MILESTONE_LEVELS.length - 1) {
    return MILESTONE_LEVELS[milestoneIndex + 1];
  }
  
  // For level 6 and beyond, generate next dynamic level
  const nextMinPoints = currentLevel.maxPoints + 1;
  return getLevelFromPoints(nextMinPoints);
};

// Keep LEVELS for backward compatibility
export const LEVELS = MILESTONE_LEVELS;

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_step',
    name: '第一步',
    description: '迈出你的第一小步',
    icon: '👣',
    condition: (stats) => stats.totalSubTasksCompleted >= 1,
  },
  {
    id: 'task_master',
    name: '目标达成',
    description: '达成你的第一个目标',
    icon: '🎯',
    condition: (stats) => stats.totalTasksCompleted >= 1,
  },
  {
    id: 'streak_3',
    name: '三连击',
    description: '连续3天完成任务',
    icon: '🔥',
    condition: (stats) => stats.streak >= 3,
  },
  {
    id: 'streak_7',
    name: '一周坚持',
    description: '连续7天完成任务',
    icon: '💪',
    condition: (stats) => stats.streak >= 7,
  },
  {
    id: 'subtasks_10',
    name: '小步快跑',
    description: '走完10小步',
    icon: '🏃',
    condition: (stats) => stats.totalSubTasksCompleted >= 10,
  },
  {
    id: 'subtasks_50',
    name: '积少成多',
    description: '走完50小步',
    icon: '🎊',
    condition: (stats) => stats.totalSubTasksCompleted >= 50,
  },
  {
    id: 'tasks_5',
    name: '五连胜',
    description: '达成5个目标',
    icon: '🏆',
    condition: (stats) => stats.totalTasksCompleted >= 5,
  },
  {
    id: 'points_500',
    name: '半千积分',
    description: '累计获得500积分',
    icon: '💎',
    condition: (stats) => stats.points >= 500,
  },
  {
    id: 'level_3',
    name: '稳步前行',
    description: '达到3级',
    icon: '🌳',
    condition: (stats) => stats.level >= 3,
  },
  {
    id: 'level_5',
    name: '炉火纯青',
    description: '达到5级',
    icon: '🔥',
    condition: (stats) => stats.level >= 5,
  },
];

export const POINTS = {
  SUB_TASK: 10,
  MAIN_TASK: 50,
  POMODORO: 15,
  STREAK_BONUS: 20,
  FIRST_TODAY: 5,
};
