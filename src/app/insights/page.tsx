"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import {
  cn,
  formatPercent,
  sphereColor,
  sphereLabel,
  statusLabel,
  statusTone,
} from "@/lib/utils";

export default function InsightsPage() {
  const { state } = useLumen();

  const sphereBars = Object.entries(
    state.goals.reduce<Record<string, { progress: number; count: number }>>(
      (acc, g) => {
        const key = g.sphere;
        if (!acc[key]) acc[key] = { progress: 0, count: 0 };
        acc[key].progress += g.progress;
        acc[key].count += 1;
        return acc;
      },
      {},
    ),
  ).map(([sphere, data]) => ({
    sphere: sphereLabel[sphere as keyof typeof sphereLabel],
    progress: Math.round(data.progress / data.count),
    fill: sphereColor[sphere as keyof typeof sphereColor],
  }));

  const completed = state.dailyActions.filter((a) => a.status === "completed").length;
  const rate = state.dailyActions.length
    ? Math.round((completed / state.dailyActions.length) * 100)
    : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Performance"
        title="Insights & review"
        description="See what you finished, what slipped, and where behavior is compounding over time."
      />

      <div className="grid grid-cols-12 gap-4 md:gap-5">
        <GlassCard className="col-span-12 md:col-span-4" delay={0.05}>
          <p className="section-label">Today&apos;s productivity</p>
          <p className="mt-3 font-display text-5xl font-bold text-white">
            {formatPercent(rate)}
          </p>
          <p className="mt-2 text-sm text-white/45">
            {completed}/{state.dailyActions.length} actions · streak{" "}
            {state.profile.streak} days
          </p>
        </GlassCard>

        <GlassCard className="col-span-12 md:col-span-8" delay={0.08}>
          <p className="section-label mb-1.5">Spheres</p>
          <h2 className="mb-4 font-display text-lg font-semibold text-white">
            Progress by life sphere
          </h2>
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sphereBars}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis
                  dataKey="sphere"
                  tick={{ fill: "rgba(255,255,255,0.38)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "rgba(255,255,255,0.32)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(18,16,26,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="progress" radius={[6, 6, 3, 3]}>
                  {sphereBars.map((entry) => (
                    <Cell key={entry.sphere} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="col-span-12 lg:col-span-6" delay={0.12}>
          <p className="section-label mb-1.5">Status</p>
          <h2 className="mb-4 font-display text-lg font-semibold text-white">
            Goal status board
          </h2>
          <ul className="space-y-2">
            {state.goals.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3.5 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{g.title}</p>
                  <p className="text-[11px] text-white/38">{sphereLabel[g.sphere]}</p>
                </div>
                <span className={cn("text-xs font-semibold", statusTone(g.status))}>
                  {statusLabel[g.status]} · {formatPercent(g.progress)}
                </span>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="col-span-12 lg:col-span-6" delay={0.16}>
          <p className="section-label mb-1.5">Advisor</p>
          <h2 className="mb-4 font-display text-lg font-semibold text-white">
            Recommendations
          </h2>
          <div className="space-y-3">
            {state.insights.map((insight) => (
              <article
                key={insight.id}
                className="rounded-xl border border-white/[0.05] bg-black/20 p-4"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300/65">
                  {insight.type}
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-white">
                  {insight.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/48">
                  {insight.body}
                </p>
              </article>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
