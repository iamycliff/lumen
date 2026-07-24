"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/lib/auth";

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, session } = useAuth();
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    if (!ready) return;
    if (!session && !isAuthPage) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
    }
    if (session && isAuthPage) {
      router.replace("/");
    }
  }, [ready, session, isAuthPage, pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-pulse rounded-full bg-violet-400/30 ring-1 ring-violet-300/40" />
      </div>
    );
  }

  if (isAuthPage) {
    return <>{children}</>;
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-pulse rounded-full bg-violet-400/30 ring-1 ring-violet-300/40" />
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
