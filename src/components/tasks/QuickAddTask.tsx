"use client";

import { FormEvent, useState } from "react";
import { format } from "date-fns";
import { Plus, Repeat } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import type { TaskPriority, TaskRepeat } from "@/lib/types";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-violet-400/40";

const selectClass =
  "h-11 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-violet-400/40";

export function QuickAddTask({
  compact = false,
  defaultGoalId,
}: {
  compact?: boolean;
  defaultGoalId?: string;
}) {
  const { state, addTask } = useLumen();
  const [title, setTitle] = useState("");
  const [goalId, setGoalId] = useState(
    defaultGoalId || state.goals[0]?.id || "",
  );
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [repeat, setRepeat] = useState<TaskRepeat>("none");
  const [flash, setFlash] = useState(false);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!title.trim() || !goalId) return;
    addTask({
      title: title.trim(),
      goalId,
      dueDate: format(new Date(), "yyyy-MM-dd"),
      priority,
      repeat,
      estimatedMinutes: 30,
    });
    setTitle("");
    setFlash(true);
    window.setTimeout(() => setFlash(false), 900);
  }

  return (
    <GlassCard className={cn(compact ? "!p-3" : "!p-4")}>
      <form
        onSubmit={submit}
        className="flex flex-col gap-2.5 md:flex-row md:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <Plus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            className={cn(inputClass, "pl-9")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Quick add a task… (Enter)"
            aria-label="Quick add task title"
          />
        </div>

        <select
          className={cn(selectClass, "md:w-[180px]")}
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          aria-label="Goal"
        >
          {state.goals.map((g) => (
            <option key={g.id} value={g.id} className="bg-[#12101a]">
              {g.title}
            </option>
          ))}
        </select>

        <select
          className={cn(selectClass, "md:w-[120px]")}
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          aria-label="Priority"
        >
          <option value="high" className="bg-[#12101a]">
            High
          </option>
          <option value="medium" className="bg-[#12101a]">
            Medium
          </option>
          <option value="low" className="bg-[#12101a]">
            Low
          </option>
        </select>

        <select
          className={cn(selectClass, "md:w-[130px]")}
          value={repeat}
          onChange={(e) => setRepeat(e.target.value as TaskRepeat)}
          aria-label="Repeat"
        >
          <option value="none" className="bg-[#12101a]">
            Once
          </option>
          <option value="daily" className="bg-[#12101a]">
            Daily
          </option>
          <option value="weekly" className="bg-[#12101a]">
            Weekly
          </option>
          <option value="monthly" className="bg-[#12101a]">
            Monthly
          </option>
        </select>

        <button
          type="submit"
          className={cn(
            "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition",
            flash
              ? "bg-emerald-400 text-[#0a1510]"
              : "bg-violet-400 text-[#120a22] hover:bg-violet-300",
          )}
        >
          {repeat !== "none" ? <Repeat className="h-3.5 w-3.5" /> : null}
          {flash ? "Added" : "Add"}
        </button>
      </form>
      {!compact ? (
        <p className="mt-2 text-[11px] text-white/35">
          Due today by default. Use New task for full details.
        </p>
      ) : null}
    </GlassCard>
  );
}
