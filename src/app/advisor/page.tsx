"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Mic, Send, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { GlassCard } from "@/components/ui/GlassCard";
import { useLumen } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function AdvisorPage() {
  const { state, askAdvisor, advisorThinking, advisorMode } = useLumen();
  const [query, setQuery] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.advisorMessages.length, advisorThinking]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q || advisorThinking) return;
    askAdvisor(q);
    setQuery("");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Intelligent guide"
        title="Personal advisor"
        description="Ask for focus, diagnosis, or a daily review. Answers use your real goals and tasks."
        actions={
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider",
              advisorMode === "ai"
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                : "border-white/12 bg-white/[0.04] text-white/50",
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {advisorMode === "ai" ? "AI connected" : "Offline rules"}
          </span>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <GlassCard
          className="advisor-mesh min-h-[65vh] overflow-hidden !border-white/12"
          delay={0.05}
        >
          <div className="relative z-10 flex h-full min-h-[65vh] flex-col">
            <div className="mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
                Conversation
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-white">
                Ask for focus, diagnosis, or a daily review
              </h2>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {state.advisorMessages.length === 0 && !advisorThinking ? (
                <p className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/50">
                  Try “What should I focus on today?” — I’ll answer from your
                  goals and open tasks.
                </p>
              ) : null}

              {state.advisorMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                    msg.role === "advisor"
                      ? "border border-white/12 bg-black/30 text-white/90 backdrop-blur"
                      : "ml-auto border border-violet-300/20 bg-violet-500/20 text-white",
                  )}
                >
                  {msg.content}
                </div>
              ))}

              {advisorThinking ? (
                <div className="max-w-[88%] rounded-2xl border border-white/12 bg-black/30 px-4 py-3 text-sm text-white/55">
                  <span className="inline-flex items-center gap-2">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:300ms]" />
                    </span>
                    Thinking…
                  </span>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>

            <form onSubmit={onSubmit} className="mt-5 flex items-center gap-2.5">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What should I focus on? What's slipping?"
                disabled={advisorThinking}
                className="h-11 flex-1 rounded-full border border-white/12 bg-black/35 px-5 text-sm text-white placeholder:text-white/35 outline-none focus:border-violet-300/35 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={advisorThinking || !query.trim()}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#120a22] transition hover:scale-[1.03] disabled:opacity-50"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={advisorThinking}
                onClick={() => askAdvisor("Give me a daily review")}
                className="mic-pulse relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-500 to-indigo-500 text-white shadow-[0_0_24px_rgba(232,121,169,0.45)] disabled:opacity-50"
                aria-label="Daily review"
              >
                <Mic className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        </GlassCard>

        <div className="space-y-4">
          <GlassCard delay={0.1}>
            <p className="section-label mb-3">Quick asks</p>
            <div className="space-y-2">
              {[
                "What should I focus on today?",
                "What am I doing wrong?",
                "How can I improve productivity?",
                "Give me a daily review",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={advisorThinking}
                  onClick={() => askAdvisor(q)}
                  className="w-full rounded-xl border border-white/[0.05] bg-white/[0.025] px-3 py-2.5 text-left text-xs font-medium text-white/65 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </GlassCard>
          <GlassCard delay={0.14}>
            <p className="section-label mb-2">Free AI setup (Gemini)</p>
            <p className="text-xs leading-relaxed text-white/48">
              1. Open{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-violet-300 underline-offset-2 hover:underline"
              >
                aistudio.google.com/apikey
              </a>{" "}
              (Google login)
              <br />
              2. Create API key → paste into{" "}
              <code className="text-violet-300">backend/.env</code> as{" "}
              <code className="text-violet-300">LUMEN_AI_API_KEY</code>
              <br />
              3. Restart PHP API (`npm run dev:api`)
            </p>
            {advisorMode !== "ai" ? (
              <p className="mt-3 text-[11px] leading-relaxed text-amber-200/70">
                Offline rules until a Gemini key is set. Chat still works.
              </p>
            ) : null}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
