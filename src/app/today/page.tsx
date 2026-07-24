"use client";

import { useMemo } from "react";
import { format, isToday, parseISO } from "date-fns";
import {
  Check,
  Circle,
  Flame,
  Target,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { QuickAddTask } from "@/components/tasks/QuickAddTask";
import { GlassCard } from "@/components/ui/GlassCard";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useLumen } from "@/lib/store";
import {
  cn,
  formatPercent,
  isTaskDueToday,
  isTaskOverdue,
  priorityLabel,
  priorityTone,
  sphereColor,
  sphereLabel,
  statusLabel,
} from "@/lib/utils";

function ProgressRing({
  value,
  size = 148,
  stroke = 10,
}: {
  value: number;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#todayRing)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ filter: "drop-shadow(0 0 10px rgba(139,124,246,0.55))" }}
        />
        <defs>
          <linearGradient id="todayRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display text-3xl font-bold text-white">
          {formatPercent(value)}
        </p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
          done
        </p>
      </div>
    </div>
  );
}

export default function TodayPage() {
  const { state, toggleAction, toggleTask } = useLumen();
  const todayKey = format(new Date(), "yyyy-MM-dd");

  const todayTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) => isTaskDueToday(t) || (isTaskOverdue(t) && t.status !== "completed"),
      ),
    [state.tasks],
  );

  const focusTasks = todayTasks.filter((t) => t.status !== "completed");
  const completedTasks = state.tasks.filter(
    (t) =>
      t.status === "completed" &&
      t.completedAt &&
      isToday(parseISO(t.completedAt)),
  );

  const focusActions = state.dailyActions.filter((a) => a.status !== "completed");
  const doneActions = state.dailyActions.filter((a) => a.status === "completed");

  const totalUnits =
    focusTasks.length +
    completedTasks.length +
    focusActions.length +
    doneActions.length;
  const doneUnits = completedTasks.length + doneActions.length;
  const rate = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;

  const dailyObjectives = state.objectives.filter(
    (o) => o.horizon === "day" && (o.startDate === todayKey || o.periodLabel.includes(format(new Date(), "d"))),
  );
  const weekObjectives = state.objectives.filter((o) => o.horizon === "week");

  return (
    <div className="relative space-y-5">
      <div className="today-hero overflow-hidden rounded-[1.6rem] border border-white/10 p-6 md:p-8">
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.2fr_auto]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 pr-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-200/90">
              <UserAvatar
                name={state.profile.name}
                src={state.profile.avatarUrl}
                size={22}
                ring={false}
              />
              Daily command
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {format(new Date(), "EEEE")}
              <span className="text-white/35"> · </span>
              {format(new Date(), "MMMM d")}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/55 md:text-base">
              Work the focus queue. Clear today&apos;s tasks. Leave completed
              work timestamped. Everything stays linked to your objectives.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 backdrop-blur">
                <p className="section-label">Focus left</p>
                <p className="mt-1 font-display text-2xl font-bold text-sky-300">
                  {focusTasks.length + focusActions.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 backdrop-blur">
                <p className="section-label">Completed</p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-300">
                  {doneUnits}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 backdrop-blur">
                <p className="section-label">Streak</p>
                <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold text-fuchsia-300">
                  <Flame className="h-5 w-5" />
                  {state.profile.streak}d
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="rounded-full border border-white/10 bg-black/30 p-4 shadow-[0_0_60px_rgba(139,124,246,0.25)] backdrop-blur-xl">
              <ProgressRing value={rate} />
            </div>
          </div>
        </div>
      </div>

      <QuickAddTask compact />

      <div className="grid grid-cols-12 gap-4 md:gap-5">
        <div className="col-span-12 space-y-4 lg:col-span-8">
          <GlassCard className="!p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="section-label mb-1">Focus queue</p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Work on these today
                </h2>
              </div>
              <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-200">
                {focusTasks.length + focusActions.length} open
              </span>
            </div>

            <div className="space-y-2.5">
              {focusTasks.map((task) => {
                const goal = state.goals.find((g) => g.id === task.goalId);
                const overdue = isTaskOverdue(task);
                return (
                  <div
                    key={task.id}
                    className="group rounded-2xl border border-white/[0.07] bg-gradient-to-r from-white/[0.04] to-transparent p-3.5 transition hover:border-violet-300/25 hover:from-violet-400/[0.08]"
                  >
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.03] text-white/35 transition hover:border-emerald-400/40 hover:text-emerald-300"
                      >
                        <Circle className="h-4 w-4" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-[15px] font-semibold text-white">
                            {task.title}
                          </h3>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                              priorityTone(task.priority),
                            )}
                          >
                            {priorityLabel[task.priority]}
                          </span>
                          {overdue && (
                            <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-300">
                              Overdue
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-white/42">
                          {goal ? `${goal.title} · ` : ""}
                          {task.objective || task.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/35">
                          <span>Due {format(parseISO(task.dueDate), "MMM d")}</span>
                          <span>{task.estimatedMinutes}m</span>
                          <span>{statusLabel[task.status]}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {focusActions.map((action) => (
                <div
                  key={action.id}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5"
                >
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => toggleAction(action.id)}
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 text-white/35 hover:border-emerald-400/40 hover:text-emerald-300"
                    >
                      <Circle className="h-4 w-4" />
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-[15px] font-semibold text-white">
                          {action.title}
                        </h3>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                          style={{
                            background: `${sphereColor[action.sphere]}18`,
                            color: sphereColor[action.sphere],
                          }}
                        >
                          {sphereLabel[action.sphere]}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/30">
                          Daily action
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {focusTasks.length + focusActions.length === 0 && (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-6 text-center">
                  <Zap className="mx-auto h-6 w-6 text-emerald-300" />
                  <p className="mt-2 font-display text-lg font-semibold text-white">
                    Focus queue clear
                  </p>
                  <p className="mt-1 text-sm text-white/50">
                    Nothing left for today. Add a daily objective or pull a task
                    forward.
                  </p>
                </div>
              )}
            </div>
          </GlassCard>

          <GlassCard className="!p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="section-label mb-1">Wins</p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Completed today
                </h2>
              </div>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                {doneUnits} done
              </span>
            </div>

            <div className="space-y-2">
              {completedTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] px-3.5 py-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-400/15 text-emerald-300"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.25} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white/85 line-through decoration-white/25">
                      {task.title}
                    </p>
                    {task.completedAt && (
                      <p className="text-[11px] text-emerald-300/80">
                        {format(parseISO(task.completedAt), "h:mm a")}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {doneActions.map((action) => (
                <div
                  key={action.id}
                  className="flex items-center gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] px-3.5 py-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleAction(action.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-400/15 text-emerald-300"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.25} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white/85 line-through decoration-white/25">
                      {action.title}
                    </p>
                    {action.completedAt && (
                      <p className="text-[11px] text-emerald-300/80">
                        {format(parseISO(action.completedAt), "h:mm a")} · daily
                        action
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {doneUnits === 0 && (
                <p className="py-4 text-center text-sm text-white/40">
                  Nothing completed yet — knock out one item from the focus queue.
                </p>
              )}
            </div>
          </GlassCard>
        </div>

        <div className="col-span-12 space-y-4 lg:col-span-4">
          <GlassCard className="advisor-mesh !border-white/12 overflow-hidden">
            <div className="relative z-10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
                Today&apos;s objectives
              </p>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
                What today is for
              </h2>
              <div className="mt-4 space-y-2.5">
                {(dailyObjectives.length
                  ? dailyObjectives
                  : state.objectives.filter((o) => o.horizon === "day")
                ).map((obj) => (
                  <div
                    key={obj.id}
                    className="rounded-xl border border-white/12 bg-black/25 p-3 backdrop-blur"
                  >
                    <div className="flex items-center gap-2">
                      <Target className="h-3.5 w-3.5 text-violet-200" />
                      <p className="text-sm font-semibold text-white">{obj.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-white/60">{obj.target}</p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-300 to-fuchsia-300"
                        style={{ width: `${obj.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
                {!dailyObjectives.length &&
                  !state.objectives.some((o) => o.horizon === "day") && (
                    <p className="text-sm text-white/65">
                      No daily objectives yet.{" "}
                      <Link href="/plan" className="underline underline-offset-2">
                        Add one in Plan
                      </Link>
                      .
                    </p>
                  )}
              </div>
            </div>
          </GlassCard>

          <GlassCard>
            <p className="section-label mb-1.5">This week</p>
            <h2 className="font-display text-lg font-semibold text-white">
              Weekly objectives
            </h2>
            <div className="mt-3 space-y-2">
              {weekObjectives.slice(0, 3).map((obj) => (
                <div
                  key={obj.id}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
                >
                  <p className="text-sm font-medium text-white/90">{obj.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    {obj.periodLabel} · {formatPercent(obj.progress)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/plan"
                className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/[0.05]"
              >
                Edit in Plan
              </Link>
              <Link
                href="/journey"
                className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/[0.05]"
              >
                View Journey
              </Link>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
