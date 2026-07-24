export type LifeSphere =
  | "work"
  | "mental"
  | "social"
  | "personal"
  | "health"
  | "growth";

export type ProgressStatus =
  | "not_started"
  | "in_progress"
  | "on_track"
  | "at_risk"
  | "completed"
  | "blocked";

export type TaskPriority = "low" | "medium" | "high";

export type TaskRepeat = "none" | "daily" | "weekly" | "monthly";

export type PlanHorizon = "year" | "month" | "week" | "day";

export interface MeasurableResult {
  metric: string;
  current: number;
  target: number;
  unit: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  sphere: LifeSphere;
  year: number;
  status: ProgressStatus;
  startDate: string;
  endDate: string;
  objective: string;
  target: string;
  expectedOutcome: string;
  measurableResult: MeasurableResult;
  progress: number;
}

/** Year / month / week / day objectives linked to a yearly goal */
export interface Objective {
  id: string;
  horizon: PlanHorizon;
  goalId?: string;
  title: string;
  objective: string;
  target: string;
  expectedOutcome: string;
  measurableResult: string;
  sphere: LifeSphere;
  status: ProgressStatus;
  progress: number;
  periodLabel: string;
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  description: string;
  dueDate: string;
  status: ProgressStatus;
  progress: number;
}

export interface Task {
  id: string;
  milestoneId?: string;
  goalId: string;
  objectiveId?: string;
  title: string;
  description: string;
  objective: string;
  target: string;
  expectedOutcome: string;
  measurableResult: string;
  dueDate: string;
  status: ProgressStatus;
  priority: TaskPriority;
  completedAt?: string;
  estimatedMinutes: number;
  createdAt: string;
  /** How often this task should spawn a next occurrence when completed */
  repeat?: TaskRepeat;
  /** Optional ISO date (yyyy-MM-dd) — stop creating occurrences after this day */
  repeatUntil?: string;
}

export interface DailyAction {
  id: string;
  taskId: string;
  goalId: string;
  title: string;
  date: string;
  status: ProgressStatus;
  completedAt?: string;
  notes?: string;
  sphere: LifeSphere;
}

export interface Insight {
  id: string;
  type: "focus" | "warning" | "win" | "tip";
  title: string;
  body: string;
  actionLabel?: string;
  createdAt: string;
}

export interface AdvisorMessage {
  id: string;
  role: "user" | "advisor";
  content: string;
  createdAt: string;
}

export interface ProgressPoint {
  month: string;
  completed: number;
  planned: number;
}

export type NewTaskInput = {
  title: string;
  description?: string;
  goalId: string;
  dueDate: string;
  priority?: TaskPriority;
  status?: ProgressStatus;
  estimatedMinutes?: number;
  objective?: string;
  target?: string;
  expectedOutcome?: string;
  measurableResult?: string;
  milestoneId?: string;
  objectiveId?: string;
  repeat?: TaskRepeat;
  repeatUntil?: string;
};

export type NewObjectiveInput = {
  horizon: PlanHorizon;
  title: string;
  objective: string;
  target: string;
  expectedOutcome: string;
  measurableResult: string;
  sphere: LifeSphere;
  goalId?: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
};

export interface AppState {
  goals: Goal[];
  objectives: Objective[];
  milestones: Milestone[];
  tasks: Task[];
  dailyActions: DailyAction[];
  insights: Insight[];
  advisorMessages: AdvisorMessage[];
  progressSeries: ProgressPoint[];
  profile: {
    name: string;
    email: string;
    streak: number;
    avatarUrl: string;
  };
}
