"use client";

import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { JourneyMap } from "@/components/journey/JourneyMap";
import { useLumen } from "@/lib/store";
import { formatPercent } from "@/lib/utils";

export default function JourneyPage() {
  const { state } = useLumen();
  const avg =
    state.goals.reduce((s, g) => s + g.progress, 0) /
    Math.max(state.goals.length, 1);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Yearly goals"
        title="Journey"
        description="Your character walks the year. Click a station to open that goal, then jump to Plan or Tasks to keep moving."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/plan"
              className="rounded-full border border-white/12 px-3.5 py-1.5 text-xs font-semibold text-white/75 hover:bg-white/[0.05]"
            >
              Plan objectives
            </Link>
            <Link
              href="/tasks"
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#120a22]"
            >
              Open tasks
            </Link>
            <div className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/55">
              {formatPercent(avg)}
            </div>
          </div>
        }
      />
      <JourneyMap />
    </div>
  );
}
