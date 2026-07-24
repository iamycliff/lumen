import type {
  AdvisorMessage,
  AppState,
  DailyAction,
  Insight,
  Objective,
  Task,
} from "@/lib/types";

type UserProfile = AppState["profile"];

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "/api").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `API ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function apiAvailable(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const health = await request<{ ok: boolean }>("/health", {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return Boolean(health?.ok);
  } catch {
    return false;
  }
}

export const api = {
  health: () => request<{ ok: boolean }>("/health"),
  getState: () => request<AppState>("/state"),
  putState: (state: AppState) =>
    request<AppState>("/state", {
      method: "PUT",
      body: JSON.stringify(state),
    }),
  patchProfile: (patch: Partial<UserProfile>) =>
    request<{ profile: UserProfile }>("/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  createTask: (task: Omit<Task, "id"> & { id?: string }) =>
    request<{ task: Task }>("/tasks", {
      method: "POST",
      body: JSON.stringify(task),
    }),
  updateTask: (id: string, patch: Partial<Task>) =>
    request<{ task: Task }>(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteTask: (id: string) =>
    request<{ ok: boolean }>(`/tasks/${id}`, { method: "DELETE" }),
  createObjective: (objective: Omit<Objective, "id"> & { id?: string }) =>
    request<{ objective: Objective }>("/objectives", {
      method: "POST",
      body: JSON.stringify(objective),
    }),
  updateObjective: (id: string, patch: Partial<Objective>) =>
    request<{ objective: Objective }>(`/objectives/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteObjective: (id: string) =>
    request<{ ok: boolean }>(`/objectives/${id}`, { method: "DELETE" }),
  updateAction: (id: string, patch: Partial<DailyAction>) =>
    request<{ action: DailyAction }>(`/actions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  askAdvisor: (query: string) =>
    request<{
      messages: AdvisorMessage[];
      answer: string;
      provider?: string;
      model?: string | null;
    }>("/advisor/ask", {
      method: "POST",
      body: JSON.stringify({ query }),
    }),
  advisorBriefing: () =>
    request<{ insights: Insight[]; provider?: string }>("/advisor/briefing", {
      method: "POST",
      body: JSON.stringify({}),
    }),
  advisorStatus: () =>
    request<{
      enabled: boolean;
      mode: "ai" | "rules";
      provider: string;
      model: string | null;
      hasKey: boolean;
    }>("/advisor/status"),
  reset: () => request<AppState>("/reset", { method: "POST" }),
};
