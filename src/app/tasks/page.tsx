"use client";

import { FormEvent, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  AlertTriangle,
  Check,
  Circle,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { TaskStatusDonut } from "@/components/charts/TaskStatusDonut";
import { PageHeader } from "@/components/layout/PageHeader";
import { QuickAddTask } from "@/components/tasks/QuickAddTask";
import { GlassCard } from "@/components/ui/GlassCard";
import { repeatLabel } from "@/lib/recurrence";
import { useLumen } from "@/lib/store";
import type { ProgressStatus, TaskPriority, TaskRepeat } from "@/lib/types";
import {
  cn,
  isTaskDueToday,
  isTaskOverdue,
  priorityLabel,
  priorityTone,
  sphereColor,
  sphereLabel,
  statusLabel,
  statusTone,
} from "@/lib/utils";

type FilterTab = "all" | "active" | "today" | "overdue" | "completed";

const selectClass =
  "h-10 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-violet-400/40";

const inputClass =
  "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-violet-400/40";

export default function TasksPage() {
  const { state, addTask, toggleTask, updateTask, deleteTask } = useLumen();
  const [tab, setTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");
  const [goalFilter, setGoalFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goalId, setGoalId] = useState(state.goals[0]?.id ?? "");
  const [dueDate, setDueDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [repeat, setRepeat] = useState<TaskRepeat>("none");
  const [repeatUntil, setRepeatUntil] = useState("");

  const counts = useMemo(() => {
    const overdue = state.tasks.filter((t) => isTaskOverdue(t)).length;
    const completed = state.tasks.filter((t) => t.status === "completed").length;
    const today = state.tasks.filter((t) => isTaskDueToday(t)).length;
    const active = state.tasks.filter((t) => t.status !== "completed").length;
    return {
      all: state.tasks.length,
      active,
      today,
      overdue,
      completed,
    };
  }, [state.tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.tasks
      .filter((task) => {
        if (tab === "active" && task.status === "completed") return false;
        if (tab === "completed" && task.status !== "completed") return false;
        if (tab === "overdue" && !isTaskOverdue(task)) return false;
        if (tab === "today" && !isTaskDueToday(task)) return false;
        if (goalFilter !== "all" && task.goalId !== goalFilter) return false;
        if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
        if (statusFilter !== "all" && task.status !== statusFilter) return false;
        if (!q) return true;
        const goal = state.goals.find((g) => g.id === task.goalId);
        return (
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          goal?.title.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aDone = a.status === "completed" ? 1 : 0;
        const bDone = b.status === "completed" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        const aOver = isTaskOverdue(a) ? 0 : 1;
        const bOver = isTaskOverdue(b) ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [
    state.tasks,
    state.goals,
    tab,
    query,
    goalFilter,
    priorityFilter,
    statusFilter,
  ]);

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !goalId) return;
    addTask({
      title,
      description,
      goalId,
      dueDate,
      priority,
      estimatedMinutes,
      repeat,
      repeatUntil: repeatUntil || undefined,
    });
    setTitle("");
    setDescription("");
    setPriority("medium");
    setEstimatedMinutes(30);
    setRepeat("none");
    setRepeatUntil("");
    setDueDate(format(new Date(), "yyyy-MM-dd"));
    setShowForm(false);
    setTab("all");
  }

  const tabs: Array<{ id: FilterTab; label: string; count: number; danger?: boolean }> =
    [
      { id: "all", label: "All", count: counts.all },
      { id: "active", label: "Active", count: counts.active },
      { id: "today", label: "Due today", count: counts.today },
      { id: "overdue", label: "Overdue", count: counts.overdue, danger: true },
      { id: "completed", label: "Completed", count: counts.completed },
    ];

  return (
    <div>
      <PageHeader
        eyebrow="Execution"
        title="Task tracker"
        description="Create tasks, filter by status and goal, clear overdues, and mark work complete with timestamps."
        actions={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#120a22] transition hover:bg-white/90"
          >
            <Plus className="h-4 w-4" strokeWidth={2.25} />
            {showForm ? "Close form" : "New task"}
          </button>
        }
      />

      <div className="mb-5">
        <QuickAddTask />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Total", value: counts.all, tone: "text-white" },
          { label: "Active", value: counts.active, tone: "text-sky-300" },
          { label: "Overdue", value: counts.overdue, tone: "text-rose-300" },
          { label: "Completed", value: counts.completed, tone: "text-emerald-300" },
        ].map((stat) => (
          <GlassCard key={stat.label} className="!p-4">
            <p className="section-label">{stat.label}</p>
            <p className={cn("mt-2 font-display text-3xl font-bold", stat.tone)}>
              {stat.value}
            </p>
          </GlassCard>
        ))}
      </div>

      {showForm && (
        <GlassCard className="mb-5">
          <p className="section-label mb-1.5">Create</p>
          <h2 className="font-display text-lg font-semibold text-white">
            Add a task
          </h2>
          <p className="mt-1 text-sm text-white/45">
            Link it to a goal so it stays purpose-connected.
          </p>
          <form onSubmit={onCreate} className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-white/45">Title</label>
              <input
                className={inputClass}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to get done?"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-white/45">
                Description
              </label>
              <textarea
                className="min-h-[84px] w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-violet-400/40"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional context"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Goal</label>
              <select
                className={cn(selectClass, "w-full")}
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                required
              >
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#12101a]">
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Due date</label>
              <input
                type="date"
                className={inputClass}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Priority</label>
              <select
                className={cn(selectClass, "w-full")}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="low" className="bg-[#12101a]">
                  Low
                </option>
                <option value="medium" className="bg-[#12101a]">
                  Medium
                </option>
                <option value="high" className="bg-[#12101a]">
                  High
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Estimate (minutes)
              </label>
              <input
                type="number"
                min={5}
                step={5}
                className={inputClass}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 30)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Repeat
              </label>
              <select
                className={cn(selectClass, "w-full")}
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as TaskRepeat)}
              >
                {(
                  ["none", "daily", "weekly", "monthly"] as TaskRepeat[]
                ).map((r) => (
                  <option key={r} value={r} className="bg-[#12101a]">
                    {repeatLabel[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Repeat until (optional)
              </label>
              <input
                type="date"
                className={inputClass}
                value={repeatUntil}
                onChange={(e) => setRepeatUntil(e.target.value)}
                disabled={repeat === "none"}
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/[0.04]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-violet-400 px-4 py-2 text-sm font-semibold text-[#120a22] hover:bg-violet-300"
              >
                Add task
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid grid-cols-12 gap-4 md:gap-5">
        <div className="col-span-12 space-y-4 lg:col-span-8">
          <GlassCard className="!p-4">
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                    tab === item.id
                      ? item.danger
                        ? "border-rose-400/35 bg-rose-400/15 text-rose-200"
                        : "border-white/15 bg-white/[0.08] text-white"
                      : "border-white/8 bg-transparent text-white/45 hover:text-white/75",
                  )}
                >
                  {item.label}
                  <span className="ml-1.5 text-white/35">{item.count}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-2 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                <input
                  className={cn(inputClass, "pl-9")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tasks or goals…"
                />
              </div>
              <select
                className={selectClass}
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value)}
              >
                <option value="all" className="bg-[#12101a]">
                  All goals
                </option>
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#12101a]">
                    {g.title}
                  </option>
                ))}
              </select>
              <select
                className={selectClass}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all" className="bg-[#12101a]">
                  All priorities
                </option>
                <option value="high" className="bg-[#12101a]">
                  High
                </option>
                <option value="medium" className="bg-[#12101a]">
                  Medium
                </option>
                <option value="low" className="bg-[#12101a]">
                  Low
                </option>
              </select>
            </div>

            <div className="mt-2">
              <select
                className={cn(selectClass, "w-full md:w-auto")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all" className="bg-[#12101a]">
                  All statuses
                </option>
                {(
                  [
                    "not_started",
                    "in_progress",
                    "completed",
                    "blocked",
                  ] as ProgressStatus[]
                ).map((s) => (
                  <option key={s} value={s} className="bg-[#12101a]">
                    {statusLabel[s]}
                  </option>
                ))}
              </select>
            </div>
          </GlassCard>

          <div className="space-y-2.5">
            {filtered.length === 0 && (
              <GlassCard>
                <p className="text-sm text-white/50">
                  No tasks match these filters. Create one or clear a filter.
                </p>
              </GlassCard>
            )}

            {filtered.map((task) => {
              const goal = state.goals.find((g) => g.id === task.goalId);
              const done = task.status === "completed";
              const overdue = isTaskOverdue(task);
              const dueToday = isTaskDueToday(task);

              return (
                <GlassCard key={task.id} className="!p-4">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
                        done
                          ? "border-emerald-400/35 bg-emerald-400/12 text-emerald-300"
                          : "border-white/12 bg-white/[0.03] text-white/35 hover:border-violet-400/35",
                      )}
                      aria-label={done ? "Mark incomplete" : "Mark complete"}
                    >
                      {done ? (
                        <Check className="h-4 w-4" strokeWidth={2.25} />
                      ) : (
                        <Circle className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3
                            className={cn(
                              "font-display text-[15px] font-semibold text-white",
                              done && "line-through decoration-white/25",
                            )}
                          >
                            {task.title}
                          </h3>
                          {task.description ? (
                            <p className="mt-1 text-xs leading-relaxed text-white/42">
                              {task.description}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          className="rounded-lg border border-white/8 p-1.5 text-white/35 transition hover:border-rose-400/30 hover:text-rose-300"
                          aria-label="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {goal && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                            style={{
                              background: `${sphereColor[goal.sphere]}18`,
                              color: sphereColor[goal.sphere],
                            }}
                          >
                            {sphereLabel[goal.sphere]}
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                            priorityTone(task.priority),
                          )}
                        >
                          {priorityLabel[task.priority]}
                        </span>
                        {(task.repeat ?? "none") !== "none" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                            <Repeat className="h-3 w-3" />
                            {repeatLabel[task.repeat ?? "none"]}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "text-[11px] font-semibold",
                            statusTone(task.status),
                          )}
                        >
                          {statusLabel[task.status]}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[11px] font-medium",
                            overdue
                              ? "text-rose-300"
                              : dueToday
                                ? "text-amber-200"
                                : "text-white/40",
                          )}
                        >
                          {overdue ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : null}
                          Due{" "}
                          {format(parseISO(task.dueDate), "MMM d, yyyy")}
                          {overdue ? " · Overdue" : dueToday ? " · Today" : ""}
                        </span>
                        <span className="text-[11px] text-white/30">
                          {task.estimatedMinutes}m
                        </span>
                      </div>

                      {goal && (
                        <p className="mt-2 truncate text-[11px] text-white/35">
                          Goal · {goal.title}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-2">
                        <select
                          className="h-8 rounded-lg border border-white/8 bg-white/[0.03] px-2 text-[11px] text-white/70 outline-none"
                          value={task.status}
                          onChange={(e) =>
                            updateTask(task.id, {
                              status: e.target.value as ProgressStatus,
                            })
                          }
                        >
                          {(
                            [
                              "not_started",
                              "in_progress",
                              "completed",
                              "blocked",
                            ] as ProgressStatus[]
                          ).map((s) => (
                            <option key={s} value={s} className="bg-[#12101a]">
                              {statusLabel[s]}
                            </option>
                          ))}
                        </select>
                        <select
                          className="h-8 rounded-lg border border-white/8 bg-white/[0.03] px-2 text-[11px] text-white/70 outline-none"
                          value={task.priority}
                          onChange={(e) =>
                            updateTask(task.id, {
                              priority: e.target.value as TaskPriority,
                            })
                          }
                        >
                          {(["low", "medium", "high"] as TaskPriority[]).map(
                            (p) => (
                              <option key={p} value={p} className="bg-[#12101a]">
                                {priorityLabel[p]}
                              </option>
                            ),
                          )}
                        </select>
                        <input
                          type="date"
                          className="h-8 rounded-lg border border-white/8 bg-white/[0.03] px-2 text-[11px] text-white/70 outline-none"
                          value={task.dueDate}
                          onChange={(e) =>
                            updateTask(task.id, { dueDate: e.target.value })
                          }
                        />
                        <select
                          className="h-8 rounded-lg border border-white/8 bg-white/[0.03] px-2 text-[11px] text-white/70 outline-none"
                          value={task.repeat ?? "none"}
                          onChange={(e) =>
                            updateTask(task.id, {
                              repeat: e.target.value as TaskRepeat,
                            })
                          }
                        >
                          {(
                            ["none", "daily", "weekly", "monthly"] as TaskRepeat[]
                          ).map((r) => (
                            <option key={r} value={r} className="bg-[#12101a]">
                              {repeatLabel[r]}
                            </option>
                          ))}
                        </select>
                      </div>

                      {done && task.completedAt && (
                        <p className="mt-2 text-[11px] font-medium text-emerald-400/80">
                          Completed{" "}
                          {format(parseISO(task.completedAt), "MMM d · h:mm a")}
                        </p>
                      )}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4">
          <TaskStatusDonut />
        </div>
      </div>
    </div>
  );
}
