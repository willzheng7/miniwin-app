export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  completedAt?: number;
  totalTimeSeconds?: number;
  // Claude CLI 做完这一步后写的一句话结论
  conclusion?: string;
}

export interface Task {
  id: string;
  title: string;
  subTasks: SubTask[];
  createdAt: number;
  completedAt?: number;
  expanded: boolean;
  completed: boolean;
  totalTimeSeconds?: number;
  // Claude CLI 写回来的结论
  conclusion?: string;
  // 结论我读过没有（Claude 每次写结论都会重置成未读）
  conclusionRead?: boolean;
}
