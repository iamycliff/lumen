import { addDays, addMonths, addWeeks, format, parseISO } from "date-fns";
import type { Task, TaskRepeat } from "@/lib/types";

export const repeatLabel: Record<TaskRepeat, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

export function nextDueDate(dueDate: string, repeat: TaskRepeat): string | null {
  if (!repeat || repeat === "none") return null;
  const base = parseISO(dueDate);
  if (Number.isNaN(base.getTime())) return null;
  if (repeat === "daily") return format(addDays(base, 1), "yyyy-MM-dd");
  if (repeat === "weekly") return format(addWeeks(base, 1), "yyyy-MM-dd");
  if (repeat === "monthly") return format(addMonths(base, 1), "yyyy-MM-dd");
  return null;
}

export function buildNextOccurrence(task: Task): Task | null {
  const repeat = task.repeat ?? "none";
  const due = nextDueDate(task.dueDate, repeat);
  if (!due) return null;
  if (task.repeatUntil && due > task.repeatUntil) return null;

  return {
    ...task,
    id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    dueDate: due,
    status: "not_started",
    completedAt: undefined,
    createdAt: new Date().toISOString(),
  };
}
