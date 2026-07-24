"use client";

import Link from "next/link";
import { AdvisorWidget } from "@/components/dashboard/AdvisorWidget";
import { DailyActionsList } from "@/components/dashboard/DailyActionsList";
import { LifeBalanceChart } from "@/components/dashboard/LifeBalanceChart";
import { MetricCards } from "@/components/dashboard/MetricCards";
import { ProgressChart } from "@/components/dashboard/ProgressChart";
import { PageHeader } from "@/components/layout/PageHeader";
import { SystemFlow } from "@/components/layout/SystemFlow";
import { GlassCard } from "@/components/ui/GlassCard";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useLumen } from "@/lib/store";
import { formatPercent, isTaskDueToday, isTaskOverdue } from "@/lib/utils";

export default function DashboardPage() {
  const { state } = useLumen();
  const done = state.dailyActions.filter((a) => a.status === "completed").length;
  const dueToday = state.tasks.filter((t) => isTaskDueToday(t)).length;
  const overdue = state.tasks.filter((t) => isTaskOverdue(t)).length;
  const avgGoal =
    state.goals.reduce((s, g) => s + g.progress, 0) /
    Math.max(state.goals.length, 1);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Home"
        title={`Hey, ${state.profile.name}`}
        description="Plan → Journey → Tasks → Today. Everything below feeds that loop."
        actions={
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3">
            <UserAvatar
              name={state.profile.name}
              src={state.profile.avatarUrl}
              size={28}
            />
            <span className="text-xs font-medium text-white/65">
              {done}/{state.dailyActions.length} today · {state.profile.streak}d
            </span>
          </div>
        }
      />

      <SystemFlow />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/today">
          <GlassCard className="!p-4 transition hover:border-white/15">
            <p className="section-label">Today</p>
            <p className="mt-2 font-display text-2xl font-bold text-sky-300">
              {dueToday} due
            </p>
            <p className="mt-1 text-xs text-white/40">
              {overdue ? `${overdue} overdue` : "Focus queue"}
            </p>
          </GlassCard>
        </Link>
        <Link href="/journey">
          <GlassCard className="!p-4 transition hover:border-white/15">
            <p className="section-label">Journey</p>
            <p className="mt-2 font-display text-2xl font-bold text-violet-300">
              {formatPercent(avgGoal)}
            </p>
            <p className="mt-1 text-xs text-white/40">Yearly path progress</p>
          </GlassCard>
        </Link>
        <Link href="/tasks">
          <GlassCard className="!p-4 transition hover:border-white/15">
            <p className="section-label">Tasks</p>
            <p className="mt-2 font-display text-2xl font-bold text-fuchsia-300">
              {state.tasks.filter((t) => t.status !== "completed").length} open
            </p>
            <p className="mt-1 text-xs text-white/40">{state.tasks.length} total</p>
          </GlassCard>
        </Link>
        <Link href="/plan">
          <GlassCard className="!p-4 transition hover:border-white/15">
            <p className="section-label">Plan</p>
            <p className="mt-2 font-display text-2xl font-bold text-emerald-300">
              {state.objectives.length}
            </p>
            <p className="mt-1 text-xs text-white/40">Objectives set</p>
          </GlassCard>
        </Link>
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-5">
        <ProgressChart />
        <MetricCards />
        <DailyActionsList />
        <LifeBalanceChart />
        <AdvisorWidget />
      </div>
    </div>
  );
}
