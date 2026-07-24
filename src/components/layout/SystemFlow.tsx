"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { href: "/plan", label: "Plan", hint: "Year → day objectives" },
  { href: "/journey", label: "Journey", hint: "Yearly path + you" },
  { href: "/tasks", label: "Tasks", hint: "Execute & track" },
  { href: "/today", label: "Today", hint: "Daily focus queue" },
  { href: "/insights", label: "Review", hint: "Performance" },
];

export function SystemFlow({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.07] bg-white/[0.025] backdrop-blur",
        compact ? "px-3 py-2.5" : "px-4 py-3.5",
      )}
    >
      {!compact && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="section-label">System flow</p>
            <p className="mt-1 text-sm text-white/45">
              Plan objectives → walk the journey → execute tasks → review today
            </p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
        {steps.map((step, i) => {
          const active =
            step.href === "/"
              ? pathname === "/"
              : pathname.startsWith(step.href);
          return (
            <div key={step.href} className="flex items-center gap-1.5 md:gap-2">
              <Link
                href={step.href}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  active
                    ? "border-violet-300/40 bg-violet-400/15 text-white shadow-[0_0_20px_rgba(139,124,246,0.25)]"
                    : "border-white/8 text-white/50 hover:border-white/15 hover:text-white/85",
                )}
                title={step.hint}
              >
                {step.label}
              </Link>
              {i < steps.length - 1 && (
                <ArrowRight className="hidden h-3.5 w-3.5 text-white/20 sm:block" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
