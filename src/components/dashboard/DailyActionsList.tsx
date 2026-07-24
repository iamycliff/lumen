"use client";

import { Check, Circle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import { cn, sphereColor, sphereLabel, statusTone } from "@/lib/utils";

export function DailyActionsList() {
  const { state, toggleAction } = useLumen();
  const actions = state.dailyActions;

  return (
    <GlassCard className="col-span-12 lg:col-span-4" delay={0.14}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="section-label mb-1.5">Execution</p>
          <h2 className="font-display text-lg font-semibold text-white">
            Today&apos;s actions
          </h2>
          <p className="mt-0.5 text-sm text-white/45">Purpose-linked daily steps</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/55">
          {actions.filter((a) => a.status === "completed").length}/{actions.length}
        </span>
      </div>

      <ul className="space-y-2">
        {actions.map((action) => {
          const goal = state.goals.find((g) => g.id === action.goalId);
          const done = action.status === "completed";
          return (
            <li key={action.id}>
              <button
                type="button"
                onClick={() => toggleAction(action.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3 py-2.5 text-left transition hover:bg-white/[0.05]",
                  done && "opacity-65",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                    done
                      ? "border-emerald-400/35 bg-emerald-400/12 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-white/35",
                  )}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                  ) : (
                    <Circle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-[13px] font-medium text-white",
                      done && "line-through decoration-white/25",
                    )}
                  >
                    {action.title}
                  </p>
                  <p className="truncate text-[11px] text-white/38">
                    <span
                      className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                      style={{ background: sphereColor[action.sphere] }}
                    />
                    {sphereLabel[action.sphere]}
                    {goal ? ` · ${goal.title}` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-[11px] font-semibold",
                    statusTone(action.status),
                  )}
                >
                  {done ? "Done" : "Open"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
