import { clsx, type ClassValue } from "clsx";
import { isBefore, isToday, parseISO, startOfDay } from "date-fns";
import type {
  LifeSphere,
  PlanHorizon,
  ProgressStatus,
  Task,
  TaskPriority,
} from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export const sphereLabel: Record<LifeSphere, string> = {
  work: "Work",
  mental: "Mental",
  social: "Social",
  personal: "Personal",
  health: "Health",
  growth: "Growth",
};

export const sphereColor: Record<LifeSphere, string> = {
  work: "#a78bfa",
  mental: "#22d3ee",
  social: "#f472b6",
  personal: "#818cf8",
  health: "#34d399",
  growth: "#c084fc",
};

export const statusLabel: Record<ProgressStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  on_track: "On track",
  at_risk: "At risk",
  completed: "Completed",
  blocked: "Blocked",
};

export const priorityLabel: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const horizonLabel: Record<PlanHorizon, string> = {
  year: "Yearly",
  month: "Monthly",
  week: "Weekly",
  day: "Daily",
};

export const horizonHint: Record<PlanHorizon, string> = {
  year: "Big-picture objectives for the year",
  month: "Monthly focus themes and outcomes",
  week: "This week's priorities and targets",
  day: "What today is supposed to produce",
};

export function statusTone(status: ProgressStatus) {
  switch (status) {
    case "completed":
    case "on_track":
      return "text-emerald-400";
    case "at_risk":
    case "blocked":
      return "text-rose-400";
    case "in_progress":
      return "text-cyan-300";
    default:
      return "text-white/45";
  }
}

export function priorityTone(priority: TaskPriority) {
  switch (priority) {
    case "high":
      return "text-rose-300 bg-rose-400/10 border-rose-400/25";
    case "medium":
      return "text-amber-200 bg-amber-400/10 border-amber-400/25";
    default:
      return "text-sky-200 bg-sky-400/10 border-sky-400/25";
  }
}

export function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

export function isTaskCompleted(task: Task) {
  return task.status === "completed";
}

export function isTaskOverdue(task: Task, today = new Date()) {
  if (isTaskCompleted(task)) return false;
  try {
    return isBefore(parseISO(task.dueDate), startOfDay(today));
  } catch {
    return false;
  }
}

export function isTaskDueToday(task: Task, today = new Date()) {
  if (isTaskCompleted(task)) return false;
  try {
    return isToday(parseISO(task.dueDate));
  } catch {
    return false;
  }
}

export function taskBucket(task: Task): "completed" | "overdue" | "today" | "upcoming" | "open" {
  if (isTaskCompleted(task)) return "completed";
  if (isTaskOverdue(task)) return "overdue";
  if (isTaskDueToday(task)) return "today";
  return "upcoming";
}
