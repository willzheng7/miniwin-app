// 鼓励话语库 - 温暖治愈风格

export interface Encouragement {
  message: string;
  emoji: string;
}

// 时段类型
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'weekend';

// 获取当前时段
export const getTimeOfDay = (): TimeOfDay => {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();
  
  // 周末
  if (day === 0 || day === 6) return 'weekend';
  
  // 根据时间段
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
};

// 时段相关的鼓励消息
export const timeBasedEncouragements: Record<TimeOfDay, Encouragement[]> = {
  morning: [
    { message: '美好的一天从完成小目标开始！', emoji: '☀️' },
    { message: '早起的你真棒！继续加油！', emoji: '🌅' },
    { message: '新的一天，新的进步！', emoji: '🌻' },
  ],
  afternoon: [
    { message: '下午茶时间也不忘进步！', emoji: '☕' },
    { message: '午后的努力也很可贵！', emoji: '🌤️' },
    { message: '保持状态，你很棒！', emoji: '💪' },
  ],
  evening: [
    { message: '傍晚了，你还在努力！', emoji: '🌆' },
    { message: '一天的坚持马上就有成果了！', emoji: '🌙' },
    { message: '今天的你超级棒！', emoji: '⭐' },
  ],
  night: [
    { message: '夜深了，你还在努力，真了不起！', emoji: '🌙' },
    { message: '深夜的付出终会有回报！', emoji: '✨' },
    { message: '记得休息，你已经很棒了！', emoji: '💤' },
  ],
  weekend: [
    { message: '周末也在进步，太棒了！', emoji: '🎉' },
    { message: '享受周末的同时也在成长！', emoji: '🎈' },
    { message: '周末的努力更值得表扬！', emoji: '🏆' },
  ],
};

// 完成子任务时的轻量鼓励
export const subtaskEncouragements: Encouragement[] = [
  { message: '小小一步，大大进步！', emoji: '🌱' },
  { message: '你正在变得更好！', emoji: '✨' },
  { message: '坚持就是胜利！', emoji: '💪' },
  { message: '每一步都算数！', emoji: '🎯' },
  { message: '继续保持这个节奏！', emoji: '🚀' },
  { message: '太棒了！又近了一步！', emoji: '🌟' },
  { message: '积少成多，加油！', emoji: '💫' },
  { message: '你的努力会有回报！', emoji: '🌈' },
  { message: '做得好！继续前进！', emoji: '👏' },
  { message: '一点一滴，聚沙成塔！', emoji: '🏔️' },
];

// 完成主任务时的庆祝性鼓励
export const mainTaskEncouragements: Encouragement[] = [
  { message: '太棒了！你征服了这个目标！', emoji: '🏆' },
  { message: '了不起！目标已达成！', emoji: '🎉' },
  { message: '你做到了！为自己骄傲吧！', emoji: '🌟' },
  { message: '胜利属于你！继续加油！', emoji: '🔥' },
  { message: '这就是你的实力！', emoji: '💎' },
  { message: '完美！你是行动派！', emoji: '🎊' },
  { message: '又一个里程碑！太厉害了！', emoji: '🚩' },
  { message: '你证明了自己！', emoji: '🏅' },
];

// 连续完成时的连击鼓励
export const streakEncouragements: Encouragement[] = [
  { message: '连续{n}天，你太厉害了！', emoji: '🔥' },
  { message: '势不可挡！保持这个节奏！', emoji: '💫' },
  { message: '{n}天连胜！你是冠军！', emoji: '👑' },
  { message: '连续{n}天坚持，了不起！', emoji: '⚡' },
];

// 连击鼓励消息
export const comboEncouragements: Encouragement[] = [
  { message: '2连击！继续保持！', emoji: '🔥' },
  { message: '3连击！势不可挡！', emoji: '🔥' },
  { message: '4连击！你太厉害了！', emoji: '💥' },
  { message: '5连击！效率爆表！', emoji: '⚡' },
  { message: '超级连击！你是传奇！', emoji: '🌟' },
];

// 心流引导鼓励 - 每条都包含 Call to Action
export const flowPulseEncouragements: Encouragement[] = [
  { message: '停不下来了吧？再来一个！', emoji: '😏' },
  { message: '心流已开启！继续冲！', emoji: '💫' },
  { message: '多巴胺在路上，再完成一个！', emoji: '🧠' },
  { message: '太爽了！下一个等着你！', emoji: '🔥' },
  { message: '这节奏太对了！保持住！', emoji: '🎵' },
  { message: '手感火热！趁热打铁！', emoji: '⚡' },
  { message: '你已起飞！别降落！', emoji: '🚀' },
  { message: '效率怪兽上线！再来！', emoji: '👾' },
  { message: '就差一点点！冲完它！', emoji: '✨' },
  { message: '状态拉满！继续输出！', emoji: '💪' },
  { message: '快感即将到来！再一个！', emoji: '🎯' },
  { message: '根本停不下来！继续！', emoji: '🌊' },
  { message: '专注力MAX！下一个！', emoji: '⭐' },
  { message: '进入神级状态！冲！', emoji: '👑' },
  { message: '这就是心流！别打断！', emoji: '💎' },
  { message: '爽到了吧？再来一个！', emoji: '🎉' },
  { message: '一气呵成！继续保持！', emoji: '🔨' },
  { message: '你太强了！再秀一个！', emoji: '🏆' },
  { message: '戒不掉了吧？那就继续！', emoji: '😈' },
  { message: '大脑说还要！满足它！', emoji: '🧠' },
];

// 获取随机心流引导鼓励
export const getRandomFlowPulseEncouragement = (): Encouragement => {
  return flowPulseEncouragements[
    Math.floor(Math.random() * flowPulseEncouragements.length)
  ];
};

// 获取连击鼓励
export const getComboEncouragement = (combo: number): Encouragement | null => {
  if (combo < 2) return null;
  const index = Math.min(combo - 2, comboEncouragements.length - 1);
  return comboEncouragements[index];
};

// 随机获取一条鼓励语
export const getRandomEncouragement = (
  type: 'subtask' | 'maintask' | 'streak' | 'time',
  streakDays?: number
): Encouragement => {
  let pool: Encouragement[];
  
  switch (type) {
    case 'subtask':
      pool = subtaskEncouragements;
      break;
    case 'maintask':
      pool = mainTaskEncouragements;
      break;
    case 'streak':
      pool = streakEncouragements;
      break;
    case 'time':
      const timeOfDay = getTimeOfDay();
      pool = timeBasedEncouragements[timeOfDay];
      break;
  }
  
  const selected = pool[Math.floor(Math.random() * pool.length)];
  
  // 替换连续天数占位符
  if (type === 'streak' && streakDays) {
    return {
      ...selected,
      message: selected.message.replace('{n}', String(streakDays)),
    };
  }
  
  return selected;
};
