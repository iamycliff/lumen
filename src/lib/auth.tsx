"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const SESSION_KEY = "lumen-session-v1";

export type AuthSession = {
  userId?: string;
  email: string;
  name: string;
  loggedInAt: string;
};

type AuthResult = { ok: true } | { ok: false; error: string };

type AuthContextValue = {
  ready: boolean;
  session: AuthSession | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (name: string, email: string, password: string) => Promise<AuthResult>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Demo credentials — seeded into the users table on API boot. */
export const DEMO_AUTH = {
  email: "clifford@lumen.app",
  password: "lumen",
  name: "Clifford",
};

function saveSession(next: AuthSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(next));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthSession;
        if (parsed?.email) setSession(parsed);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false as const, error: "Email and password are required." };
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized, password }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as {
        session?: AuthSession;
        profile?: { name: string; email: string };
        error?: string;
      } | null;

      if (res.ok && data) {
        const next: AuthSession = data.session ?? {
          email: data.profile?.email ?? normalized,
          name: data.profile?.name ?? DEMO_AUTH.name,
          loggedInAt: new Date().toISOString(),
        };
        saveSession(next);
        setSession(next);
        return { ok: true as const };
      }

      return {
        ok: false as const,
        error: data?.error || "Wrong email or password.",
      };
    } catch {
      /* offline / no API — demo login below */
    }

    if (
      normalized === DEMO_AUTH.email.toLowerCase() &&
      password === DEMO_AUTH.password
    ) {
      const next: AuthSession = {
        userId: "user-demo",
        email: DEMO_AUTH.email,
        name: DEMO_AUTH.name,
        loggedInAt: new Date().toISOString(),
      };
      saveSession(next);
      setSession(next);
      return { ok: true as const };
    }

    return {
      ok: false as const,
      error: "Wrong email or password. Start the API to use signed-up accounts.",
    };
  }, []);

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const trimmedName = name.trim();
      const normalized = email.trim().toLowerCase();

      if (!trimmedName || !normalized || !password) {
        return {
          ok: false as const,
          error: "Name, email, and password are required.",
        };
      }
      if (password.length < 6) {
        return {
          ok: false as const,
          error: "Password must be at least 6 characters.",
        };
      }

      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmedName,
            email: normalized,
            password,
          }),
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as {
          session?: AuthSession;
          error?: string;
        } | null;

        if (res.ok && data?.session) {
          saveSession(data.session);
          setSession(data.session);
          return { ok: true as const };
        }

        return {
          ok: false as const,
          error:
            data?.error ||
            (res.status === 409
              ? "An account with that email already exists."
              : "Could not create account."),
        };
      } catch {
        return {
          ok: false as const,
          error: "API is offline. Start the PHP server to sign up.",
        };
      }
    },
    [],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ ready, session, login, signup, logout }),
    [ready, session, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
