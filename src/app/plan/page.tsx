"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import type { LifeSphere, Objective, PlanHorizon } from "@/lib/types";
import {
  cn,
  formatPercent,
  horizonHint,
  horizonLabel,
  sphereColor,
  sphereLabel,
  statusLabel,
  statusTone,
} from "@/lib/utils";

const spheres: LifeSphere[] = [
  "work",
  "mental",
  "social",
  "personal",
  "health",
  "growth",
];

const horizons: PlanHorizon[] = ["year", "month", "week", "day"];

const inputClass =
  "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-violet-400/40";

const selectClass =
  "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-violet-400/40";

function defaultsForHorizon(horizon: PlanHorizon) {
  const now = new Date();
  if (horizon === "year") {
    return {
      periodLabel: format(now, "yyyy"),
      startDate: `${format(now, "yyyy")}-01-01`,
      endDate: `${format(now, "yyyy")}-12-31`,
    };
  }
  if (horizon === "month") {
    return {
      periodLabel: format(now, "MMMM yyyy"),
      startDate: format(startOfMonth(now), "yyyy-MM-dd"),
      endDate: format(endOfMonth(now), "yyyy-MM-dd"),
    };
  }
  if (horizon === "week") {
    const start = startOfWeek(now, { weekStartsOn: 1 });
    const end = endOfWeek(now, { weekStartsOn: 1 });
    return {
      periodLabel: `${format(start, "MMM d")}–${format(end, "d")}`,
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd"),
    };
  }
  return {
    periodLabel: format(now, "MMM d"),
    startDate: format(now, "yyyy-MM-dd"),
    endDate: format(now, "yyyy-MM-dd"),
  };
}

export default function PlanPage() {
  const { state, addObjective, deleteObjective, updateObjective } = useLumen();
  const [horizon, setHorizon] = useState<PlanHorizon>("year");
  const [showForm, setShowForm] = useState(true);

  const defaults = defaultsForHorizon(horizon);
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [target, setTarget] = useState("");
  const [expectedOutcome, setExpectedOutcome] = useState("");
  const [measurableResult, setMeasurableResult] = useState("");
  const [sphere, setSphere] = useState<LifeSphere>("work");
  const [goalId, setGoalId] = useState(state.goals[0]?.id ?? "");
  const [periodLabel, setPeriodLabel] = useState(defaults.periodLabel);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);

  function switchHorizon(next: PlanHorizon) {
    setHorizon(next);
    const d = defaultsForHorizon(next);
    setPeriodLabel(d.periodLabel);
    setStartDate(d.startDate);
    setEndDate(d.endDate);
  }

  const items = useMemo(
    () => state.objectives.filter((o) => o.horizon === horizon),
    [state.objectives, horizon],
  );

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !objective.trim()) return;
    addObjective({
      horizon,
      title,
      objective,
      target,
      expectedOutcome,
      measurableResult,
      sphere,
      goalId: goalId || undefined,
      periodLabel,
      startDate,
      endDate,
    });
    setTitle("");
    setObjective("");
    setTarget("");
    setExpectedOutcome("");
    setMeasurableResult("");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Plan"
        title="Objectives"
        description={`${horizonHint[horizon]}. Link each one to a yearly goal, then execute in Tasks / Today.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/journey"
              className="rounded-full border border-white/12 px-3.5 py-1.5 text-xs font-semibold text-white/75"
            >
              See Journey
            </Link>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#120a22]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} />
              {showForm ? "Hide form" : "Add objective"}
            </button>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {horizons.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => switchHorizon(h)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition",
              horizon === h
                ? "border-violet-300/40 bg-violet-400/15 text-white shadow-[0_0_24px_rgba(139,124,246,0.25)]"
                : "border-white/8 text-white/45 hover:text-white/80",
            )}
          >
            {horizonLabel[h]}
            <span className="ml-1.5 text-white/35">
              {state.objectives.filter((o) => o.horizon === h).length}
            </span>
          </button>
        ))}
      </div>

      {showForm && (
        <GlassCard className="mb-5 plan-glow">
          <p className="section-label mb-1.5">Create {horizonLabel[horizon].toLowerCase()}</p>
          <h2 className="font-display text-xl font-semibold text-white">
            New {horizonLabel[horizon].toLowerCase()} objective
          </h2>
          <p className="mt-1 text-sm text-white/45">{horizonHint[horizon]}</p>

          <form onSubmit={onCreate} className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-white/45">Title</label>
              <input
                className={inputClass}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  horizon === "year"
                    ? "e.g. Launch Lumen publicly in 2026"
                    : horizon === "day"
                      ? "e.g. Today: close the execution loop"
                      : "Name this objective"
                }
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-white/45">Objective</label>
              <textarea
                className="min-h-[72px] w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-violet-400/40"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="What are you trying to achieve?"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Target</label>
              <input
                className={inputClass}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Specific target"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Expected outcome
              </label>
              <input
                className={inputClass}
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
                placeholder="What success looks like"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Measurable result
              </label>
              <input
                className={inputClass}
                value={measurableResult}
                onChange={(e) => setMeasurableResult(e.target.value)}
                placeholder="How you'll know it's done"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Sphere</label>
              <select
                className={selectClass}
                value={sphere}
                onChange={(e) => setSphere(e.target.value as LifeSphere)}
              >
                {spheres.map((s) => (
                  <option key={s} value={s} className="bg-[#12101a]">
                    {sphereLabel[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Link yearly goal
              </label>
              <select
                className={selectClass}
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
              >
                <option value="" className="bg-[#12101a]">
                  None
                </option>
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#12101a]">
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">
                Period label
              </label>
              <input
                className={inputClass}
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">Start</label>
              <input
                type="date"
                className={inputClass}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-white/45">End</label>
              <input
                type="date"
                className={inputClass}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex justify-end pt-1">
              <button
                type="submit"
                className="rounded-full bg-gradient-to-r from-violet-400 to-sky-400 px-5 py-2.5 text-sm font-semibold text-[#0b0714] shadow-[0_0_28px_rgba(139,124,246,0.35)]"
              >
                Save {horizonLabel[horizon].toLowerCase()} objective
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="space-y-3">
        {items.length === 0 && (
          <GlassCard>
            <p className="text-sm text-white/50">
              No {horizonLabel[horizon].toLowerCase()} objectives yet. Use the
              form above to add your first one.
            </p>
          </GlassCard>
        )}

        {items.map((item) => {
          const goal = state.goals.find((g) => g.id === item.goalId);
          return (
            <GlassCard key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        background: `${sphereColor[item.sphere]}18`,
                        color: sphereColor[item.sphere],
                      }}
                    >
                      {sphereLabel[item.sphere]}
                    </span>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                      {item.periodLabel}
                    </span>
                    <span className={cn("text-xs font-semibold", statusTone(item.status))}>
                      {statusLabel[item.status]}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-white/50">{item.objective}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-display text-2xl font-bold text-white">
                    {formatPercent(item.progress)}
                  </p>
                  <button
                    type="button"
                    onClick={() => deleteObjective(item.id)}
                    className="rounded-lg border border-white/8 p-2 text-white/35 hover:text-rose-300"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400"
                  style={{ width: `${item.progress}%` }}
                />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Target", item.target],
                  ["Expected outcome", item.expectedOutcome],
                  ["Measurable result", item.measurableResult],
                  ["Linked goal", goal?.title ?? "—"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/[0.05] bg-black/20 p-3"
                  >
                    <p className="section-label mb-1">{label}</p>
                    <p className="text-xs text-white/70">{value || "—"}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <select
                  className="h-8 rounded-lg border border-white/8 bg-white/[0.03] px-2 text-[11px] text-white/70"
                  value={item.status}
                  onChange={(e) =>
                    updateObjective(item.id, {
                      status: e.target.value as Objective["status"],
                    })
                  }
                >
                  {(
                    [
                      "not_started",
                      "in_progress",
                      "on_track",
                      "at_risk",
                      "completed",
                    ] as const
                  ).map((s) => (
                    <option key={s} value={s} className="bg-[#12101a]">
                      {statusLabel[s]}
                    </option>
                  ))}
                </select>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={item.progress}
                  onChange={(e) =>
                    updateObjective(item.id, {
                      progress: Number(e.target.value),
                    })
                  }
                  className="w-40 accent-violet-400"
                />
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
