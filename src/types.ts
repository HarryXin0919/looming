// Looming 的持久化数据结构 —— 状态活在磁盘上，不在 LLM 的上下文里。

export type TaskStatus = 'todo' | 'doing' | 'done' | 'blocked';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: number; // 数字越小越优先
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Backlog {
  tasks: Task[];
}

export interface JournalEntry {
  ts: string;
  iteration: number;
  taskId?: string;
  summary: string;
  isError: boolean;
  costUsd?: number;
  numTurns?: number;
  sessionId?: string;
  learnings?: string[];
}

export interface DaemonState {
  iteration: number;
  startedAt: string;
  lastSessionId?: string;
  totalCostUsd: number;
  status: 'idle' | 'running' | 'stopped' | 'paused';
  // 每日预算窗口（按本地日期滚动，跨重启持久）
  dayKey?: string;        // 'YYYY-MM-DD'(本地)
  dayCostUsd?: number;    // 今日累计花费
  dayTokens?: number;     // 今日累计 token
}

// 每轮 claude 必须在回复结尾输出的结构化报告（循环据此更新待办/日志）
export interface LoomingReport {
  summary: string;
  taskUpdates?: { id: string; status: TaskStatus; notes?: string }[];
  newTasks?: { title: string; priority?: number; notes?: string }[];
  learnings?: string[];
  missionComplete?: boolean;
  blocked?: boolean;
  blockedReason?: string;
}
