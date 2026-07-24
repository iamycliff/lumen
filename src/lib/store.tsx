"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, apiAvailable } from "./api";
import { ruleBasedAdvisor } from "./advisor";
import { buildNextOccurrence } from "./recurrence";
import { seedData } from "./seed";
import type {
  AppState,
  DailyAction,
  NewObjectiveInput,
  NewTaskInput,
  Objective,
  ProgressStatus,
  Task,
  TaskPriority,
} from "./types";

const STORAGE_KEY = "lumen-state-v5";

type TaskPatch = Partial<
  Pick<
    Task,
    | "title"
    | "description"
    | "dueDate"
    | "priority"
    | "status"
    | "goalId"
    | "estimatedMinutes"
    | "objective"
    | "target"
    | "expectedOutcome"
    | "measurableResult"
    | "repeat"
    | "repeatUntil"
  >
>;

interface LumenContextValue {
  state: AppState;
  ready: boolean;
  usingApi: boolean;
  advisorThinking: boolean;
  advisorMode: "ai" | "rules" | "unknown";
  toggleAction: (id: string) => void;
  toggleTask: (id: string) => void;
  addTask: (input: NewTaskInput) => void;
  updateTask: (id: string, patch: TaskPatch) => void;
  deleteTask: (id: string) => void;
  addObjective: (input: NewObjectiveInput) => void;
  updateObjective: (
    id: string,
    patch: Partial<
      Pick<
        Objective,
        | "title"
        | "objective"
        | "target"
        | "expectedOutcome"
        | "measurableResult"
        | "status"
        | "progress"
        | "sphere"
        | "goalId"
        | "periodLabel"
        | "startDate"
        | "endDate"
      >
    >,
  ) => void;
  deleteObjective: (id: string) => void;
  askAdvisor: (query: string) => void;
  refreshBriefing: () => void;
  resetDemo: () => void;
}

const LumenContext = createContext<LumenContextValue | null>(null);

function normalizeTask(task: Task): Task {
  return {
    ...task,
    priority: task.priority ?? "medium",
    repeat: task.repeat ?? "none",
    createdAt: task.createdAt ?? task.dueDate ?? new Date().toISOString(),
  };
}

function persistCreatedTask(task: Task, usingApi: boolean) {
  if (!usingApi) return;
  void api
    .createTask(task)
    .then(({ task: created }) => {
      /* id may differ from server — sync later via state refresh if needed */
      void created;
    })
    .catch(() => {});
}

function normalizeState(raw: AppState): AppState {
  return {
    ...seedData,
    ...raw,
    profile: {
      ...seedData.profile,
      ...(raw.profile ?? {}),
      avatarUrl: raw.profile?.avatarUrl || seedData.profile.avatarUrl,
    },
    objectives: raw.objectives ?? seedData.objectives,
    tasks: (raw.tasks ?? seedData.tasks).map(normalizeTask),
    dailyActions: raw.dailyActions ?? seedData.dailyActions,
    insights: raw.insights ?? seedData.insights,
    advisorMessages: raw.advisorMessages ?? seedData.advisorMessages,
    progressSeries: raw.progressSeries ?? seedData.progressSeries,
    goals: raw.goals ?? seedData.goals,
    milestones: raw.milestones ?? seedData.milestones,
  };
}

function loadLocalState(): AppState {
  if (typeof window === "undefined") return seedData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData;
    return normalizeState(JSON.parse(raw) as AppState);
  } catch {
    return seedData;
  }
}

export function LumenProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(seedData);
  const [ready, setReady] = useState(false);
  const [usingApi, setUsingApi] = useState(false);
  const [advisorThinking, setAdvisorThinking] = useState(false);
  const [advisorMode, setAdvisorMode] = useState<"ai" | "rules" | "unknown">(
    "unknown",
  );
  const usingApiRef = useRef(false);
  const askingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const online = await apiAvailable();
      if (cancelled) return;

      if (online) {
        try {
          const remote = await api.getState();
          if (cancelled) return;
          const normalized = normalizeState(remote);
          setState(normalized);
          setUsingApi(true);
          usingApiRef.current = true;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          try {
            const status = await api.advisorStatus();
            if (!cancelled) {
              setAdvisorMode(status.mode === "ai" ? "ai" : "rules");
            }
          } catch {
            if (!cancelled) setAdvisorMode("rules");
          }
          setReady(true);
          return;
        } catch {
          // fall through to local
        }
      }

      const local = loadLocalState();
      setState(local);
      setUsingApi(false);
      usingApiRef.current = false;
      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  const toggleAction = useCallback((id: string) => {
    setState((prev) => {
      const current = prev.dailyActions.find((a) => a.id === id);
      if (!current) return prev;

      const nextStatus: ProgressStatus =
        current.status === "completed" ? "not_started" : "completed";
      const completedAt =
        nextStatus === "completed" ? new Date().toISOString() : undefined;

      const dailyActions: DailyAction[] = prev.dailyActions.map((action) =>
        action.id === id
          ? { ...action, status: nextStatus, completedAt }
          : action,
      );

      const tasks = prev.tasks.map((task) => {
        const related = dailyActions.filter((a) => a.taskId === task.id);
        if (!related.length) return task;
        const allDone = related.every((a) => a.status === "completed");
        return {
          ...task,
          status: allDone
            ? ("completed" as const)
            : task.status === "completed"
              ? ("in_progress" as const)
              : task.status,
          completedAt: allDone ? new Date().toISOString() : undefined,
        };
      });

      if (usingApiRef.current) {
        void api
          .updateAction(id, { status: nextStatus, completedAt })
          .catch(() => {});
      }

      return { ...prev, dailyActions, tasks };
    });
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((prev) => {
      const current = prev.tasks.find((t) => t.id === id);
      if (!current) return prev;

      const done = current.status === "completed";
      const patch: Partial<Task> = {
        status: done ? "in_progress" : "completed",
        completedAt: done ? undefined : new Date().toISOString(),
      };

      const updated = prev.tasks.map((task) =>
        task.id === id ? { ...task, ...patch } : task,
      );

      let tasks = updated;
      if (!done) {
        const completed = { ...current, ...patch };
        const next = buildNextOccurrence(completed);
        if (next) {
          tasks = [normalizeTask(next), ...updated];
          persistCreatedTask(next, usingApiRef.current);
        }
      }

      if (usingApiRef.current) {
        void api.updateTask(id, patch).catch(() => {});
      }

      return { ...prev, tasks };
    });
  }, []);

  const addTask = useCallback((input: NewTaskInput) => {
    setState((prev) => {
      const goal = prev.goals.find((g) => g.id === input.goalId);
      const now = new Date().toISOString();
      const task: Task = {
        id: `t-${Date.now()}`,
        milestoneId: input.milestoneId,
        objectiveId: input.objectiveId,
        goalId: input.goalId,
        title: input.title.trim(),
        description: input.description?.trim() || "",
        objective: input.objective?.trim() || goal?.objective || "",
        target: input.target?.trim() || goal?.target || "",
        expectedOutcome:
          input.expectedOutcome?.trim() || goal?.expectedOutcome || "",
        measurableResult:
          input.measurableResult?.trim() ||
          (goal
            ? `${goal.measurableResult.metric}: ${goal.measurableResult.target} ${goal.measurableResult.unit}`
            : ""),
        dueDate: input.dueDate,
        status: input.status ?? "not_started",
        priority: (input.priority ?? "medium") as TaskPriority,
        estimatedMinutes: input.estimatedMinutes ?? 30,
        createdAt: now,
        repeat: input.repeat ?? "none",
        repeatUntil: input.repeatUntil,
      };

      if (usingApiRef.current) {
        void api
          .createTask(task)
          .then(({ task: created }) => {
            setState((current) => ({
              ...current,
              tasks: [
                normalizeTask(created),
                ...current.tasks.filter((t) => t.id !== task.id),
              ],
            }));
          })
          .catch(() => {});
      }

      return { ...prev, tasks: [task, ...prev.tasks] };
    });
  }, []);

  const updateTask = useCallback((id: string, patch: TaskPatch) => {
    setState((prev) => {
      const current = prev.tasks.find((t) => t.id === id);
      if (!current) return prev;

      const nextTask = { ...current, ...patch };
      if (patch.status === "completed" && !current.completedAt) {
        nextTask.completedAt = new Date().toISOString();
      }
      if (patch.status && patch.status !== "completed") {
        nextTask.completedAt = undefined;
      }

      let tasks = prev.tasks.map((task) =>
        task.id === id ? nextTask : task,
      );

      const becomingComplete =
        patch.status === "completed" && current.status !== "completed";
      if (becomingComplete) {
        const spawned = buildNextOccurrence(nextTask);
        if (spawned) {
          tasks = [normalizeTask(spawned), ...tasks];
          persistCreatedTask(spawned, usingApiRef.current);
        }
      }

      if (usingApiRef.current) {
        void api.updateTask(id, patch).catch(() => {});
      }

      return { ...prev, tasks };
    });
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      dailyActions: prev.dailyActions.filter((a) => a.taskId !== id),
    }));

    if (usingApiRef.current) {
      void api.deleteTask(id).catch(() => {});
    }
  }, []);

  const addObjective = useCallback((input: NewObjectiveInput) => {
    setState((prev) => {
      const objective: Objective = {
        id: `obj-${Date.now()}`,
        horizon: input.horizon,
        goalId: input.goalId || undefined,
        title: input.title.trim(),
        objective: input.objective.trim(),
        target: input.target.trim(),
        expectedOutcome: input.expectedOutcome.trim(),
        measurableResult: input.measurableResult.trim(),
        sphere: input.sphere,
        status: "not_started",
        progress: 0,
        periodLabel: input.periodLabel.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        createdAt: new Date().toISOString(),
      };

      if (usingApiRef.current) {
        void api
          .createObjective(objective)
          .then(({ objective: created }) => {
            setState((current) => ({
              ...current,
              objectives: [
                created,
                ...current.objectives.filter((o) => o.id !== objective.id),
              ],
            }));
          })
          .catch(() => {});
      }

      return { ...prev, objectives: [objective, ...prev.objectives] };
    });
  }, []);

  const updateObjective = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          Objective,
          | "title"
          | "objective"
          | "target"
          | "expectedOutcome"
          | "measurableResult"
          | "status"
          | "progress"
          | "sphere"
          | "goalId"
          | "periodLabel"
          | "startDate"
          | "endDate"
        >
      >,
    ) => {
      setState((prev) => ({
        ...prev,
        objectives: prev.objectives.map((o) =>
          o.id === id ? { ...o, ...patch } : o,
        ),
      }));

      if (usingApiRef.current) {
        void api.updateObjective(id, patch).catch(() => {});
      }
    },
    [],
  );

  const deleteObjective = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      objectives: prev.objectives.filter((o) => o.id !== id),
    }));

    if (usingApiRef.current) {
      void api.deleteObjective(id).catch(() => {});
    }
  }, []);

  const askAdvisor = useCallback((query: string) => {
    const q = query.trim();
    if (!q || askingRef.current) return;

    const now = new Date().toISOString();
    const userMsg = {
      id: `u-${now}`,
      role: "user" as const,
      content: q,
      createdAt: now,
    };

    askingRef.current = true;
    setAdvisorThinking(true);
    setState((prev) => ({
      ...prev,
      advisorMessages: [...prev.advisorMessages, userMsg],
    }));

    const finishLocal = () => {
      setState((prev) => {
        const answer = ruleBasedAdvisor.answerAdvisorQuery(prev, q);
        const stamp = new Date().toISOString();
        return {
          ...prev,
          advisorMessages: [
            ...prev.advisorMessages,
            {
              id: `a-${stamp}`,
              role: "advisor",
              content: answer,
              createdAt: stamp,
            },
          ],
        };
      });
      setAdvisorMode("rules");
      setAdvisorThinking(false);
      askingRef.current = false;
    };

    if (!usingApiRef.current) {
      finishLocal();
      return;
    }

    void api
      .askAdvisor(q)
      .then(({ messages, provider }) => {
        const assistant = messages.find((m) => m.role === "advisor");
        setState((prev) => {
          // User message already optimistic — only append advisor reply
          const withoutDupUser = prev.advisorMessages.filter(
            (m) => m.id !== userMsg.id,
          );
          return {
            ...prev,
            advisorMessages: [
              ...withoutDupUser,
              userMsg,
              ...(assistant
                ? [assistant]
                : messages.filter((m) => m.role === "advisor")),
            ],
          };
        });
        setAdvisorMode(provider === "rules" ? "rules" : "ai");
      })
      .catch(() => {
        finishLocal();
      })
      .finally(() => {
        setAdvisorThinking(false);
        askingRef.current = false;
      });
  }, []);

  const refreshBriefing = useCallback(() => {
    if (usingApiRef.current) {
      void api
        .advisorBriefing()
        .then(({ insights }) => {
          setState((prev) => ({ ...prev, insights }));
        })
        .catch(() => {
          setState((prev) => ({
            ...prev,
            insights: ruleBasedAdvisor.generateDailyBriefing(prev),
          }));
        });
      return;
    }

    setState((prev) => ({
      ...prev,
      insights: ruleBasedAdvisor.generateDailyBriefing(prev),
    }));
  }, []);

  const resetDemo = useCallback(() => {
    if (usingApiRef.current) {
      void api
        .reset()
        .then((remote) => {
          const normalized = normalizeState(remote);
          setState(normalized);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        })
        .catch(() => {
          localStorage.removeItem(STORAGE_KEY);
          setState(seedData);
        });
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    setState(seedData);
  }, []);

  const value = useMemo(
    () => ({
      state,
      ready,
      usingApi,
      advisorThinking,
      advisorMode,
      toggleAction,
      toggleTask,
      addTask,
      updateTask,
      deleteTask,
      addObjective,
      updateObjective,
      deleteObjective,
      askAdvisor,
      refreshBriefing,
      resetDemo,
    }),
    [
      state,
      ready,
      usingApi,
      advisorThinking,
      advisorMode,
      toggleAction,
      toggleTask,
      addTask,
      updateTask,
      deleteTask,
      addObjective,
      updateObjective,
      deleteObjective,
      askAdvisor,
      refreshBriefing,
      resetDemo,
    ],
  );

  return <LumenContext.Provider value={value}>{children}</LumenContext.Provider>;
}

export function useLumen() {
  const ctx = useContext(LumenContext);
  if (!ctx) throw new Error("useLumen must be used within LumenProvider");
  return ctx;
}
