"use client";

import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import { formatPercent } from "@/lib/utils";

function TickBar({
  value,
  variant = "cyan",
}: {
  value: number;
  variant?: "cyan" | "magenta";
}) {
  const filled = Math.round((Math.min(100, Math.max(0, value)) / 100) * 18);
  return (
    <div className={`progress-ticks ${variant === "magenta" ? "magenta" : ""}`}>
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className={i < filled ? "on" : ""} />
      ))}
    </div>
  );
}

export function MetricCards() {
  const { state } = useLumen();
  const today = state.dailyActions;
  const done = today.filter((a) => a.status === "completed").length;
  const rate = today.length ? Math.round((done / today.length) * 100) : 0;
  const avgGoal =
    state.goals.reduce((sum, g) => sum + g.progress, 0) /
    Math.max(state.goals.length, 1);
  const atRisk = state.goals.filter((g) => g.status === "at_risk").length;

  return (
    <div className="col-span-12 flex flex-col gap-4 lg:col-span-4">
      <GlassCard delay={0.08} className="flex-1">
        <p className="section-label">Daily completion</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <p className="font-display text-[2.35rem] font-bold leading-none tracking-tight text-white">
            {formatPercent(rate)}
          </p>
          <p className="pb-0.5 text-sm font-medium text-emerald-400">+{done} done</p>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400"
              style={{ width: `${rate}%` }}
            />
          </div>
          <TickBar value={rate} />
        </div>
        <p className="mt-3 text-xs text-white/40">
          {done} of {today.length} linked actions · streak {state.profile.streak}d
        </p>
      </GlassCard>

      <GlassCard delay={0.12} className="flex-1">
        <p className="section-label">Goal momentum</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <p className="font-display text-[2.35rem] font-bold leading-none tracking-tight text-white">
            {formatPercent(avgGoal)}
          </p>
          <p
            className={`pb-0.5 text-sm font-medium ${atRisk ? "text-rose-400" : "text-emerald-400"}`}
          >
            {atRisk ? `${atRisk} at risk` : "On track"}
          </p>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-violet-500"
              style={{ width: `${avgGoal}%` }}
            />
          </div>
          <TickBar value={avgGoal} variant="magenta" />
        </div>
        <p className="mt-3 text-xs text-white/40">
          Average across {state.goals.length} yearly objectives
        </p>
      </GlassCard>
    </div>
  );
}
