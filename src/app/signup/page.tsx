"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Hexagon, Lock, Mail, User } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    const result = await signup(name, email, password);
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    router.replace("/");
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/25 ring-1 ring-white/15">
          <Hexagon className="h-7 w-7 text-violet-100" strokeWidth={1.75} />
        </div>
        <p className="font-display text-xs font-bold tracking-[0.28em] text-white/50">
          LUMEN
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white">
          Create account
        </h1>
        <p className="mt-2 text-sm text-white/45">
          Start tracking goals, tasks, and daily focus.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-[1.4rem] border border-white/[0.08] bg-white/[0.035] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl"
      >
        <label className="mb-1.5 block text-xs text-white/45">Name</label>
        <div className="relative mb-4">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            autoComplete="name"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-400/40"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            required
          />
        </div>

        <label className="mb-1.5 block text-xs text-white/45">Email</label>
        <div className="relative mb-4">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            type="email"
            autoComplete="email"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-400/40"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <label className="mb-1.5 block text-xs text-white/45">Password</label>
        <div className="relative mb-4">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            type="password"
            autoComplete="new-password"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-400/40"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            minLength={6}
            required
          />
        </div>

        <label className="mb-1.5 block text-xs text-white/45">
          Confirm password
        </label>
        <div className="relative mb-5">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            type="password"
            autoComplete="new-password"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-400/40"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
            minLength={6}
            required
          />
        </div>

        {error ? (
          <p className="mb-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-full bg-white text-sm font-semibold text-[#120a22] transition hover:bg-white/90 disabled:opacity-60"
        >
          {busy ? "Creating account…" : "Create account"}
        </button>

        <p className="mt-5 text-center text-[12px] text-white/40">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-violet-300 hover:text-violet-200"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
