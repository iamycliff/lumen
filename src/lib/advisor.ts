import type { AppState, DailyAction, Insight } from "./types";

/**
 * Rule-based advisor for MVP.
 * Swap `generateDailyBriefing` / `answerAdvisorQuery` with an LLM later —
 * keep the same return shapes so UI does not need to change.
 */
export interface AdvisorProvider {
  generateDailyBriefing(state: AppState): Insight[];
  answerAdvisorQuery(state: AppState, query: string): string;
}

function completionRate(actions: DailyAction[]) {
  if (!actions.length) return 0;
  const done = actions.filter((a) => a.status === "completed").length;
  return Math.round((done / actions.length) * 100);
}

export const ruleBasedAdvisor: AdvisorProvider = {
  generateDailyBriefing(state) {
    const today = state.dailyActions;
    const rate = completionRate(today);
    const atRisk = state.goals.filter((g) => g.status === "at_risk");
    const insights: Insight[] = [];

    insights.push({
      id: `brief-focus-${Date.now()}`,
      type: "focus",
      title: rate < 50 ? "Finish one hard thing first" : "Keep momentum on linked work",
      body:
        rate < 50
          ? "Completion is under half for today. Pick the highest-leverage incomplete action and close it before switching contexts."
          : "You're moving. Protect the remaining incomplete actions from distraction — finish the linked set.",
      actionLabel: "Open Today",
      createdAt: new Date().toISOString(),
    });

    if (atRisk.length) {
      insights.push({
        id: `brief-warn-${Date.now()}`,
        type: "warning",
        title: `${atRisk[0].title} needs attention`,
        body: `Status is at risk. Expected outcome: ${atRisk[0].expectedOutcome}. Take one concrete action toward "${atRisk[0].target}" today.`,
        actionLabel: "View goal",
        createdAt: new Date().toISOString(),
      });
    }

    if (state.profile.streak >= 7) {
      insights.push({
        id: `brief-win-${Date.now()}`,
        type: "win",
        title: `${state.profile.streak}-day streak is working`,
        body: "Consistency is compounding. Keep tomorrow's list short enough that finishing is inevitable.",
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  },

  answerAdvisorQuery(state, query) {
    const q = query.toLowerCase();
    const today = state.dailyActions;
    const incomplete = today.filter((a) => a.status !== "completed");
    const atRisk = state.goals.filter((g) => g.status === "at_risk");

    if (q.includes("focus") || q.includes("next") || q.includes("should i")) {
      if (incomplete.length) {
        const next = incomplete[0];
        const goal = state.goals.find((g) => g.id === next.goalId);
        return `Do this next: "${next.title}". It feeds ${goal?.title ?? "your active goal"}. Objective: ${goal?.objective ?? "forward progress"}. When done, mark it complete with today's date so the system can update your performance picture.`;
      }
      return "Everything on today's list is complete. Pull one task from an at-risk goal or stop for the day — overloading tomorrow kills the streak.";
    }

    if (q.includes("wrong") || q.includes("improve") || q.includes("behind")) {
      if (atRisk.length) {
        return `The leak is ${atRisk.map((g) => g.title).join(", ")}. You're tracking well on work/health, but social consistency is under target (${atRisk[0].measurableResult.current}/${atRisk[0].measurableResult.target} ${atRisk[0].measurableResult.unit}). Fix: schedule two 10-minute outreach blocks this week and protect them like meetings.`;
      }
      return "No major leaks right now. Improve by tightening estimates — a few tasks are running long relative to their measurable results.";
    }

    if (q.includes("save") || q.includes("time") || q.includes("productiv")) {
      return `Today's completion rate is ${completionRate(today)}%. Highest leverage: batch communication after deep work, and only schedule actions that map to an objective + measurable result. Orphan tasks are the productivity tax.`;
    }

    if (q.includes("summary") || q.includes("review") || q.includes("today")) {
      const done = today.filter((a) => a.status === "completed").length;
      return `Daily review — ${done}/${today.length} actions complete (${completionRate(today)}%). Remaining: ${incomplete.map((a) => a.title).join("; ") || "nothing"}. Streak: ${state.profile.streak} days. Recommendation: close the social action before evening — that's the fragile sphere.`;
    }

    return `I read your system as ${state.goals.filter((g) => g.status === "on_track").length} goals on track, ${atRisk.length} at risk. Ask me what to focus on, what's slipping, or request a daily review — I'll answer from your goals, targets, and today's actions. AI models can plug into this same interface later.`;
  },
};
