"use client";

import { useMemo, useState } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
} from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import { formatPercent, sphereColor, sphereLabel } from "@/lib/utils";

export function LifeBalanceChart() {
  const { state } = useLumen();
  const [activeIndex, setActiveIndex] = useState(0);

  const bySphere = useMemo(
    () =>
      Object.entries(
        state.goals.reduce<Record<string, number>>((acc, goal) => {
          acc[goal.sphere] = (acc[goal.sphere] ?? 0) + goal.progress;
          return acc;
        }, {}),
      ).map(([sphere, progress]) => ({
        name: sphereLabel[sphere as keyof typeof sphereLabel] ?? sphere,
        value: progress,
        color: sphereColor[sphere as keyof typeof sphereColor] ?? "#8b7cf6",
      })),
    [state.goals],
  );

  const used = Math.round(
    state.goals.reduce((s, g) => s + g.progress, 0) /
      Math.max(state.goals.length, 1),
  );

  const renderSlice = (props: PieSectorDataItem) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload } =
      props;
    const name = (payload as { name?: string } | undefined)?.name;
    const index = bySphere.findIndex((s) => s.name === name);
    const isActive = index === activeIndex;
    return (
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={(innerRadius as number) - (isActive ? 1 : 0)}
        outerRadius={(outerRadius as number) + (isActive ? 7 : 0)}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        stroke="rgba(6,6,10,0.65)"
        strokeWidth={3}
        style={{
          filter: isActive ? `drop-shadow(0 0 12px ${fill}80)` : undefined,
          cursor: "pointer",
        }}
      />
    );
  };

  return (
    <GlassCard className="col-span-12 md:col-span-6 lg:col-span-4" delay={0.18}>
      <div className="mb-1">
        <p className="section-label mb-1.5">Balance</p>
        <h2 className="font-display text-lg font-semibold text-white">Life spheres</h2>
        <p className="mt-0.5 text-sm text-white/45">Progress mix across goals</p>
      </div>

      <div className="relative mx-auto h-[200px] w-full max-w-[220px]">
        <div
          className="pointer-events-none absolute inset-[20%] rounded-full opacity-60 blur-2xl"
          style={{
            background: `radial-gradient(circle, ${bySphere[activeIndex]?.color ?? "transparent"}66, transparent 70%)`,
          }}
        />
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <defs>
              {bySphere.map((entry) => (
                <linearGradient
                  key={entry.name}
                  id={`sphere-${entry.name}`}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop offset="0%" stopColor={entry.color} stopOpacity={1} />
                  <stop offset="100%" stopColor={entry.color} stopOpacity={0.6} />
                </linearGradient>
              ))}
            </defs>
            <Tooltip
              contentStyle={{
                background: "rgba(18,16,26,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            <Pie
              data={bySphere}
              dataKey="value"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={4}
              stroke="none"
              shape={renderSlice}
              onMouseEnter={(_, index) => setActiveIndex(index)}
            >
              {bySphere.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={`url(#sphere-${entry.name})`}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-[1.75rem] font-bold text-white">
            {formatPercent(used)}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
            used
          </p>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        {bySphere.map((entry, index) => (
          <button
            key={entry.name}
            type="button"
            onMouseEnter={() => setActiveIndex(index)}
            className="flex items-center gap-2 text-left text-xs text-white/50"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: entry.color,
                boxShadow:
                  activeIndex === index ? `0 0 8px ${entry.color}` : undefined,
              }}
            />
            {entry.name}
            <span className="ml-auto font-medium text-white/35">
              {Math.round(entry.value)}%
            </span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}
