"use client";

import type { ReactNode } from "react";
import { TopNav } from "./TopNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 mx-auto min-h-screen w-full max-w-[1320px] px-4 py-5 sm:px-6 md:px-8 md:py-7">
      <TopNav />
      <main className="pb-10">{children}</main>
    </div>
  );
}
