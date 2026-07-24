"use client";

import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import { cn } from "@/lib/utils";

const toneMap = {
  focus: "border-sky-400/25 bg-sky-400/10 text-sky-200",
  warning: "border-rose-400/25 bg-rose-400/10 text-rose-200",
  win: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  tip: "border-violet-400/25 bg-violet-400/10 text-violet-200",
};

export function InsightsStrip() {
  const { state, refreshBriefing } = useLumen();

  return (
    <GlassCard className="col-span-12" delay={0.26}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label mb-1.5">Guidance</p>
          <h2 className="font-display text-lg font-semibold text-white">
            Advisor briefing
          </h2>
          <p className="mt-0.5 text-sm text-white/45">
            Focus, risks, and wins from your live system state
          </p>
        </div>
        <button
          type="button"
          onClick={refreshBriefing}
          className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/65 transition hover:bg-white/[0.08] hover:text-white"
        >
          Refresh briefing
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {state.insights.map((insight) => (
          <article
            key={insight.id}
            className="rounded-xl border border-white/[0.05] bg-white/[0.025] p-4"
          >
            <span
              className={cn(
                "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                toneMap[insight.type],
              )}
            >
              {insight.type}
            </span>
            <h3 className="mt-3 text-sm font-semibold text-white">{insight.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/48">{insight.body}</p>
          </article>
        ))}
      </div>
    </GlassCard>
  );
}
