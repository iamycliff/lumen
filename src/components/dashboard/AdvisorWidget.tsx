"use client";

import { FormEvent, useState } from "react";
import { Keyboard, Mic, X } from "lucide-react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";

const prompts = [
  "What should I focus on today?",
  "What am I doing wrong?",
  "Give me a daily review",
];

export function AdvisorWidget() {
  const { state, askAdvisor } = useLumen();
  const [query, setQuery] = useState("");
  const latest = [...state.advisorMessages].reverse().find((m) => m.role === "advisor");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    askAdvisor(q);
    setQuery("");
  }

  return (
    <GlassCard
      className="advisor-mesh col-span-12 min-h-[300px] overflow-hidden !border-white/12 md:col-span-6 lg:col-span-4"
      delay={0.22}
      strong
    >
      <div className="relative z-10 flex h-full min-h-[260px] flex-col">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Personal advisor
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
              How can I help you move today?
            </h2>
          </div>
          <button
            type="button"
            className="rounded-full border border-white/12 bg-black/20 p-1.5 text-white/55"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <motion.p
          key={latest?.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 line-clamp-4 flex-1 text-sm leading-relaxed text-white/82"
        >
          {latest?.content ??
            "Ask what to focus on, what's slipping, or request a daily review."}
        </motion.p>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => askAdvisor(p)}
              className="rounded-full border border-white/12 bg-black/25 px-2.5 py-1 text-[10px] font-medium text-white/70 backdrop-blur transition hover:bg-black/40 hover:text-white"
            >
              {p}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="relative mt-auto flex items-center gap-2.5">
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-black/25 text-white/65"
            aria-label="Keyboard"
          >
            <Keyboard className="h-4 w-4" />
          </button>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Lumen…"
            className="h-10 flex-1 rounded-full border border-white/12 bg-black/30 px-4 text-sm text-white placeholder:text-white/35 outline-none focus:border-violet-300/35"
          />

          <button
            type="submit"
            className="mic-pulse relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-500 to-indigo-500 text-white shadow-[0_0_24px_rgba(232,121,169,0.45)]"
            aria-label="Ask advisor"
          >
            <Mic className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </GlassCard>
  );
}
