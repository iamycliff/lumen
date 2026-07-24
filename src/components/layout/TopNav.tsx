"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Hexagon, LogOut } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useAuth } from "@/lib/auth";
import { useLumen } from "@/lib/store";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/today", label: "Today" },
  { href: "/journey", label: "Journey" },
  { href: "/tasks", label: "Tasks" },
  { href: "/plan", label: "Plan" },
  { href: "/insights", label: "Review" },
  { href: "/advisor", label: "Advisor" },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { state } = useLumen();
  const { logout } = useAuth();

  return (
    <header className="relative z-20 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-[0.7rem] bg-gradient-to-br from-violet-500/35 to-sky-500/20 ring-1 ring-white/12">
              <Hexagon className="h-[18px] w-[18px] text-violet-200" strokeWidth={1.75} />
            </span>
            <span className="font-display text-[1.05rem] font-bold tracking-[0.14em] text-white">
              LUMEN
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 rounded-full border border-white/[0.07] bg-white/[0.025] p-1 backdrop-blur-xl xl:flex">
            {links.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href) ||
                    (link.href === "/journey" && pathname.startsWith("/goals"));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  data-active={active}
                  className={cn(
                    "nav-pill rounded-full px-3.5 py-1.5 text-[13px] text-white/50 hover:text-white/80",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/65 transition hover:bg-white/[0.07]"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/65 transition hover:bg-white/[0.07] sm:flex"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3.5">
            <UserAvatar
              name={state.profile.name}
              src={state.profile.avatarUrl || "/clifford-avatar.png"}
              size={28}
            />
            <div className="hidden leading-tight sm:block">
              <p className="text-[13px] font-semibold text-white">{state.profile.name}</p>
              <p className="text-[10px] text-white/40">{state.profile.streak}d streak</p>
            </div>
          </div>
        </div>
      </div>

      <nav className="mt-4 flex w-full gap-0.5 overflow-x-auto rounded-full border border-white/[0.07] bg-white/[0.025] p-1 xl:hidden">
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              data-active={active}
              className="nav-pill whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs text-white/50"
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
