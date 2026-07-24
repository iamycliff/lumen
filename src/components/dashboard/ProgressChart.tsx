"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; dataKey: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const completed = payload.find((p) => p.dataKey === "completed")?.value ?? 0;
  const planned = payload.find((p) => p.dataKey === "planned")?.value ?? 0;
  const delta = planned
    ? Math.round(((completed - planned * 0.85) / planned) * 1000) / 10
    : 0;

  return (
    <div className="rounded-xl border border-white/12 bg-[#12101a]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xl">
      <p className="mb-0.5 text-[11px] text-white/45">{label} 2026</p>
      <p className="font-display text-xl font-semibold text-white">
        {completed}
        <span className="ml-2 text-xs font-medium text-emerald-400">
          {delta >= 0 ? "+" : ""}
          {delta}%
        </span>
      </p>
      <p className="mt-0.5 text-[10px] text-white/40">completed · planned {planned}</p>
    </div>
  );
}

export function ProgressChart() {
  const { state } = useLumen();

  return (
    <GlassCard className="col-span-12 min-h-[340px] lg:col-span-8" delay={0.04}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="section-label mb-1.5">Performance</p>
          <h2 className="font-display text-lg font-semibold text-white">
            Execution analysis
          </h2>
          <p className="mt-1 text-sm text-white/45">
            Completed vs planned actions across the year
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-white/50">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            Completed
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            Planned
          </span>
        </div>
      </div>

      <div className="chart-glow h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={state.progressSeries}
            margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b7cf6" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#8b7cf6" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
              </linearGradient>
              <pattern
                id="stripePattern"
                patternUnits="userSpaceOnUse"
                width="8"
                height="8"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="rgba(139,124,246,0.16)"
                  strokeWidth="2"
                />
              </pattern>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis
              dataKey="month"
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
              content={<CustomTooltip />}
              cursor={{ stroke: "rgba(255,255,255,0.1)" }}
            />
            <Area
              type="monotone"
              dataKey="planned"
              stroke="#38bdf8"
              strokeWidth={2.2}
              fill="url(#plannedGrad)"
              className="recharts-area-cyan"
              activeDot={{ r: 4, fill: "#38bdf8", stroke: "#fff", strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="completed"
              stroke="#8b7cf6"
              strokeWidth={2.4}
              fill="url(#stripePattern)"
              activeDot={{ r: 5, fill: "#8b7cf6", stroke: "#fff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
