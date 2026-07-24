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
import { formatPercent, isTaskOverdue } from "@/lib/utils";

type Slice = {
  key: string;
  name: string;
  value: number;
  color: string;
  glow: string;
};

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: Slice }>;
}) {
  if (!active || !payload?.[0]) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-white/12 bg-[#12101a]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="font-semibold text-white">{item.name}</p>
      <p className="mt-0.5 text-white/50">{item.value} tasks</p>
    </div>
  );
}

export function TaskStatusDonut({ className }: { className?: string }) {
  const { state } = useLumen();
  const [activeIndex, setActiveIndex] = useState(0);

  const slices = useMemo(() => {
    const open = state.tasks.filter(
      (t) =>
        t.status !== "completed" &&
        !isTaskOverdue(t) &&
        t.status !== "blocked",
    ).length;
    const overdue = state.tasks.filter((t) => isTaskOverdue(t)).length;
    const completed = state.tasks.filter((t) => t.status === "completed").length;
    const blocked = state.tasks.filter((t) => t.status === "blocked").length;

    return [
      {
        key: "open",
        name: "Open",
        value: open,
        color: "#38bdf8",
        glow: "rgba(56,189,248,0.45)",
      },
      {
        key: "overdue",
        name: "Overdue",
        value: overdue,
        color: "#fb7185",
        glow: "rgba(251,113,133,0.45)",
      },
      {
        key: "completed",
        name: "Completed",
        value: completed,
        color: "#34d399",
        glow: "rgba(52,211,153,0.45)",
      },
      {
        key: "blocked",
        name: "Blocked",
        value: blocked,
        color: "#a78bfa",
        glow: "rgba(167,139,250,0.4)",
      },
    ].filter((s) => s.value > 0) as Slice[];
  }, [state.tasks]);

  const total = state.tasks.length;
  const completedRate = total
    ? Math.round(
        (state.tasks.filter((t) => t.status === "completed").length / total) *
          100,
      )
    : 0;
  const active = slices[activeIndex] ?? slices[0];

  const renderSlice = (props: PieSectorDataItem) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload } =
      props;
    const slice = payload as Slice | undefined;
    const index = slices.findIndex((s) => s.key === slice?.key);
    const isActive = index === activeIndex;
    return (
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={(innerRadius as number) - (isActive ? 2 : 0)}
        outerRadius={(outerRadius as number) + (isActive ? 8 : 0)}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        stroke="rgba(6,6,10,0.7)"
        strokeWidth={3}
        style={{
          filter: isActive ? `drop-shadow(0 0 14px ${fill}88)` : undefined,
          cursor: "pointer",
          transition: "all 0.2s ease",
        }}
      />
    );
  };

  return (
    <GlassCard className={className}>
      <div className="mb-1">
        <p className="section-label mb-1.5">Distribution</p>
        <h2 className="font-display text-lg font-semibold text-white">
          Task status
        </h2>
        <p className="mt-0.5 text-sm text-white/45">Live mix across your tracker</p>
      </div>

      <div className="relative mx-auto mt-2 h-[220px] w-full max-w-[240px]">
        <div
          className="pointer-events-none absolute inset-[18%] rounded-full opacity-70 blur-2xl"
          style={{
            background: `radial-gradient(circle, ${active?.glow ?? "transparent"}, transparent 70%)`,
          }}
        />
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <defs>
              {slices.map((slice) => (
                <linearGradient
                  key={slice.key}
                  id={`grad-${slice.key}`}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop offset="0%" stopColor={slice.color} stopOpacity={1} />
                  <stop offset="100%" stopColor={slice.color} stopOpacity={0.65} />
                </linearGradient>
              ))}
            </defs>
            <Tooltip content={<ChartTooltip />} />
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={4}
              stroke="none"
              shape={renderSlice}
              onMouseEnter={(_, index) => setActiveIndex(index)}
            >
              {slices.map((slice) => (
                <Cell key={slice.key} fill={`url(#grad-${slice.key})`} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-[1.85rem] font-bold text-white">
            {formatPercent(completedRate)}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
            done
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {slices.map((slice, index) => {
          const pct = total ? Math.round((slice.value / total) * 100) : 0;
          return (
            <button
              key={slice.key}
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                activeIndex === index
                  ? "border-white/12 bg-white/[0.05]"
                  : "border-transparent bg-white/[0.02] hover:bg-white/[0.04]"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  background: slice.color,
                  boxShadow: `0 0 10px ${slice.glow}`,
                }}
              />
              <span className="text-sm text-white/75">{slice.name}</span>
              <span className="ml-auto text-xs font-semibold text-white/45">
                {slice.value} · {pct}%
              </span>
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
}
