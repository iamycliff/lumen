"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function GlassCard({
  children,
  className,
  delay: _delay = 0,
  strong = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  strong?: boolean;
}) {
  return (
    <section
      className={cn(
        "relative rounded-[1.25rem] p-5 md:p-6",
        strong ? "glass-strong" : "glass",
        className,
      )}
    >
      {children}
    </section>
  );
}
