"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import type { Goal } from "@/lib/types";
import {
  cn,
  formatPercent,
  sphereColor,
  sphereLabel,
  statusLabel,
  statusTone,
} from "@/lib/utils";

type Point = { x: number; y: number; goal: Goal };

function buildPath(points: Point[]) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function stationPositions(goals: Goal[]): Point[] {
  const left = 90;
  const right = 830;
  const midY = 140;
  return goals.map((goal, i) => {
    const t = goals.length === 1 ? 0.5 : i / (goals.length - 1);
    const x = left + (right - left) * t;
    const y = midY + Math.sin(t * Math.PI * 1.15) * 38 * (i % 2 === 0 ? 1 : -0.85);
    return { x, y, goal };
  });
}

function avatarAlong(points: Point[], progress01: number) {
  if (!points.length) return { x: 90, y: 140 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y };
  const clamped = Math.min(0.97, Math.max(0.03, progress01));
  const seg = clamped * (points.length - 1);
  const i = Math.floor(seg);
  const t = seg - i;
  const a = points[i];
  const b = points[Math.min(i + 1, points.length - 1)];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

export function JourneyMap() {
  const { state } = useLumen();
  const goals = useMemo(
    () => [...state.goals].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [state.goals],
  );
  const [selectedId, setSelectedId] = useState(goals[0]?.id ?? "");
  const selected = goals.find((g) => g.id === selectedId) ?? goals[0];

  const points = useMemo(() => stationPositions(goals), [goals]);
  const pathD = useMemo(() => buildPath(points), [points]);

  const avgProgress =
    goals.reduce((s, g) => s + g.progress, 0) / Math.max(goals.length, 1);
  const avatarPos = avatarAlong(points, avgProgress / 100);

  const milestones = state.milestones.filter((m) => m.goalId === selected?.id);
  const relatedTasks = state.tasks.filter((t) => t.goalId === selected?.id);
  const doneTasks = relatedTasks.filter((t) => t.status === "completed").length;
  const avatarSrc = state.profile.avatarUrl || "/clifford-avatar.png";

  return (
    <div className="space-y-4">
      <GlassCard className="journey-stage overflow-hidden !p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <img
              src={avatarSrc}
              alt={state.profile.name}
              className="h-11 w-11 rounded-full object-cover ring-2 ring-violet-300/40 shadow-[0_0_20px_rgba(167,139,250,0.45)]"
            />
            <div>
              <p className="section-label mb-0.5">Year path</p>
              <h2 className="font-display text-lg font-semibold text-white md:text-xl">
                {state.profile.name}&apos;s 2026 journey
              </h2>
            </div>
          </div>
          <div className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/60">
            Overall {formatPercent(avgProgress)}
          </div>
        </div>

        <div className="relative px-2 pb-3 pt-1 md:px-4">
          <p className="px-3 pt-2 text-xs text-white/40 md:px-2">
            Tap a station. Your character moves as yearly progress rises.
          </p>
          <div className="relative">
            <svg
              viewBox="0 0 920 280"
              className="h-auto w-full"
              role="img"
              aria-label={`${state.profile.name} journey map`}
            >
              <defs>
                <linearGradient id="journeyTrail" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="journeyGlow" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                  <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
                </linearGradient>
                <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <ellipse cx="180" cy="70" rx="150" ry="45" fill="rgba(56,189,248,0.06)" />
              <ellipse cx="740" cy="200" rx="160" ry="50" fill="rgba(244,114,182,0.07)" />

              <path
                d={pathD}
                fill="none"
                stroke="url(#journeyGlow)"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke="url(#journeyTrail)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              <text x="48" y="120" fill="rgba(255,255,255,0.35)" fontSize="11">
                Start
              </text>
              <text x="860" y="120" fill="rgba(255,255,255,0.35)" fontSize="11">
                Peak
              </text>

              {points.map(({ x, y, goal }, index) => {
                const active = goal.id === selected?.id;
                const color = sphereColor[goal.sphere];
                const short =
                  goal.title.length > 18 ? `${goal.title.slice(0, 16)}…` : goal.title;
                return (
                  <g
                    key={goal.id}
                    transform={`translate(${x}, ${y})`}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedId(goal.id)}
                  >
                    <circle
                      r={active ? 26 : 20}
                      fill="rgba(8,8,14,0.92)"
                      stroke={color}
                      strokeWidth={active ? 3 : 2}
                      filter={active ? "url(#softGlow)" : undefined}
                    />
                    <circle r={active ? 10 : 8} fill={color} />
                    <text
                      y={44}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.78)"
                      fontSize="11"
                      fontWeight={600}
                    >
                      {index + 1}. {short}
                    </text>
                    <text
                      y={58}
                      textAnchor="middle"
                      fill={color}
                      fontSize="11"
                      fontWeight={700}
                    >
                      {formatPercent(goal.progress)}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Clifford character overlay on the path */}
            <motion.div
              className="pointer-events-none absolute z-10"
              initial={false}
              animate={{
                left: `${(avatarPos.x / 920) * 100}%`,
                top: `${(avatarPos.y / 280) * 100}%`,
              }}
              transition={{ type: "spring", stiffness: 65, damping: 15 }}
              style={{ x: "-50%", y: "-50%" }}
            >
              <div className="relative">
                <div className="absolute inset-[-6px] rounded-full bg-violet-400/30 blur-md" />
                <img
                  src={avatarSrc}
                  alt={state.profile.name}
                  className="relative h-14 w-14 rounded-full object-cover ring-[3px] ring-white/90 shadow-[0_0_24px_rgba(167,139,250,0.55)] md:h-16 md:w-16"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </GlassCard>

      {selected && (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <GlassCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{
                      background: `${sphereColor[selected.sphere]}18`,
                      color: sphereColor[selected.sphere],
                    }}
                  >
                    {sphereLabel[selected.sphere]}
                  </span>
                  <span className={cn("text-xs font-semibold", statusTone(selected.status))}>
                    {statusLabel[selected.status]}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {selected.title}
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm text-white/50">
                  {selected.description}
                </p>
              </div>
              <p className="font-display text-3xl font-bold text-white">
                {formatPercent(selected.progress)}
              </p>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${selected.progress}%`,
                  background: `linear-gradient(90deg, ${sphereColor[selected.sphere]}, #f472b6)`,
                }}
              />
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                ["Objective", selected.objective],
                ["Target", selected.target],
                ["Expected outcome", selected.expectedOutcome],
                [
                  "Measurable",
                  `${selected.measurableResult.metric}: ${selected.measurableResult.current}/${selected.measurableResult.target} ${selected.measurableResult.unit}`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-white/[0.05] bg-black/20 p-3"
                >
                  <p className="section-label mb-1">{label}</p>
                  <p className="text-xs leading-relaxed text-white/70">{value}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard>
            <p className="section-label mb-1.5">Linked to this goal</p>
            <h3 className="font-display text-lg font-semibold text-white">
              Next steps
            </h3>
            <p className="mt-2 text-sm text-white/45">
              {doneTasks}/{relatedTasks.length} tasks done · {milestones.length}{" "}
              milestones
            </p>
            <div className="mt-4 space-y-2">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.05] bg-black/20 px-3 py-2"
                >
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: sphereColor[selected.sphere] }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white/85">
                      {m.title}
                    </p>
                    <p className="text-[10px] text-white/35">
                      {formatPercent(m.progress)} · {statusLabel[m.status]}
                    </p>
                  </div>
                </div>
              ))}
              {!milestones.length && (
                <p className="text-xs text-white/40">No milestones yet for this goal.</p>
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
