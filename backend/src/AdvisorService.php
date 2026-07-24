<?php

declare(strict_types=1);

namespace Lumen;

final class AdvisorService
{
    public function __construct(
        private LlmClient $llm,
    ) {
    }

    public function status(): array
    {
        $status = $this->llm->status();
        $status['mode'] = $status['enabled'] ? 'ai' : 'rules';
        return $status;
    }

    public function answer(array $state, string $query): array
    {
        $fallback = $this->ruleAnswer($state, $query);

        if (!$this->llm->enabled()) {
            return [
                'answer' => $fallback,
                'provider' => 'rules',
                'model' => null,
            ];
        }

        $messages = [
            [
                'role' => 'system',
                'content' => $this->systemPrompt($state),
            ],
            [
                'role' => 'user',
                'content' => $query,
            ],
        ];

        // Short recent chat history for continuity
        $history = array_slice($state['advisorMessages'] ?? [], -6);
        foreach ($history as $msg) {
            $role = ($msg['role'] ?? '') === 'user' ? 'user' : 'assistant';
            $content = trim((string) ($msg['content'] ?? ''));
            if ($content === '') {
                continue;
            }
            // Insert before the latest user turn
            array_splice($messages, -1, 0, [[
                'role' => $role,
                'content' => $content,
            ]]);
        }

        $answer = $this->llm->chat($messages, 450);
        if ($answer === null) {
            return [
                'answer' => $fallback . "\n\n_(AI unavailable — used offline guidance.)_",
                'provider' => 'rules',
                'model' => null,
            ];
        }

        $status = $this->llm->status();
        return [
            'answer' => $answer,
            'provider' => (string) ($status['provider'] ?? 'ai'),
            'model' => $status['model'] ?? null,
        ];
    }

    public function briefing(array $state): array
    {
        // Prefer structured rule insights (stable for UI). Optionally enrich with AI tip.
        $insights = $this->ruleBriefing($state);

        if ($this->llm->enabled()) {
            $tip = $this->llm->chat([
                [
                    'role' => 'system',
                    'content' => $this->systemPrompt($state) . "\nRespond with ONE short actionable tip (max 40 words). No preamble.",
                ],
                [
                    'role' => 'user',
                    'content' => 'Give me one tip for today based on my goals and incomplete work.',
                ],
            ], 120);

            if (is_string($tip) && $tip !== '') {
                array_unshift($insights, [
                    'id' => 'brief-ai-' . time(),
                    'type' => 'tip',
                    'title' => 'Advisor tip',
                    'body' => $tip,
                    'actionLabel' => 'Open Advisor',
                    'createdAt' => date('c'),
                ]);
            }
        }

        return $insights;
    }

    private function systemPrompt(array $state): string
    {
        $profile = $state['profile'] ?? [];
        $name = $profile['name'] ?? 'friend';
        $streak = (int) ($profile['streak'] ?? 0);

        $goals = [];
        foreach (array_slice($state['goals'] ?? [], 0, 8) as $g) {
            $mr = $g['measurableResult'] ?? [];
            $goals[] = sprintf(
                '- [%s] %s | status=%s | progress=%s%% | objective=%s | target=%s | metric=%s %s/%s %s',
                $g['sphere'] ?? 'work',
                $g['title'] ?? '',
                $g['status'] ?? '',
                $g['progress'] ?? 0,
                $g['objective'] ?? '',
                $g['target'] ?? '',
                $mr['metric'] ?? '',
                $mr['current'] ?? 0,
                $mr['target'] ?? 0,
                $mr['unit'] ?? ''
            );
        }

        $actions = [];
        foreach (array_slice($state['dailyActions'] ?? [], 0, 12) as $a) {
            $actions[] = sprintf(
                '- %s [%s]',
                $a['title'] ?? '',
                $a['status'] ?? ''
            );
        }

        $tasks = [];
        foreach (array_slice($state['tasks'] ?? [], 0, 12) as $t) {
            if (($t['status'] ?? '') === 'completed') {
                continue;
            }
            $tasks[] = sprintf(
                '- %s | due %s | priority %s | repeat %s',
                $t['title'] ?? '',
                $t['dueDate'] ?? '',
                $t['priority'] ?? 'medium',
                $t['repeat'] ?? 'none'
            );
        }

        return <<<PROMPT
You are Lumen, a sharp personal development advisor for {$name}.
Be direct, specific, and practical. No fluff, no motivational posters.
Ground every answer in the user's real goals, tasks, and daily actions below.
Prefer one clear next action. Keep answers under 120 words unless they ask for a full review.
Never invent goals or tasks that are not listed.

Streak: {$streak} days

Goals:
{$this->joinOrNone($goals)}

Open tasks:
{$this->joinOrNone($tasks)}

Today's actions:
{$this->joinOrNone($actions)}
PROMPT;
    }

    private function joinOrNone(array $lines): string
    {
        return $lines ? implode("\n", $lines) : '- none';
    }

    private function ruleAnswer(array $state, string $query): string
    {
        $q = strtolower($query);
        $today = $state['dailyActions'] ?? [];
        $incomplete = array_values(array_filter($today, static fn ($a) => ($a['status'] ?? '') !== 'completed'));
        $atRisk = array_values(array_filter($state['goals'] ?? [], static fn ($g) => ($g['status'] ?? '') === 'at_risk'));
        $rate = $this->completionRate($today);

        if (str_contains($q, 'focus') || str_contains($q, 'next') || str_contains($q, 'should i')) {
            if ($incomplete) {
                $next = $incomplete[0];
                $goal = $this->findGoal($state, $next['goalId'] ?? '');
                return sprintf(
                    'Do this next: "%s". It feeds %s. Objective: %s. Mark it complete with today\'s date when done.',
                    $next['title'],
                    $goal['title'] ?? 'your active goal',
                    $goal['objective'] ?? 'forward progress'
                );
            }
            return 'Everything on today\'s list is complete. Pull one task from an at-risk goal or stop for the day.';
        }

        if (str_contains($q, 'wrong') || str_contains($q, 'improve') || str_contains($q, 'behind')) {
            if ($atRisk) {
                $g = $atRisk[0];
                $mr = $g['measurableResult'] ?? [];
                return sprintf(
                    'The leak is %s. Expected outcome: %s. Current: %s/%s %s. Take one concrete action toward "%s" today.',
                    $g['title'],
                    $g['expectedOutcome'] ?? '',
                    $mr['current'] ?? 0,
                    $mr['target'] ?? 0,
                    $mr['unit'] ?? '',
                    $g['target'] ?? 'the target'
                );
            }
            return 'No major leaks right now. Tighten estimates — a few tasks may be running long.';
        }

        if (str_contains($q, 'summary') || str_contains($q, 'review') || str_contains($q, 'today')) {
            $done = count($today) - count($incomplete);
            $remaining = array_map(static fn ($a) => $a['title'], $incomplete);
            return sprintf(
                'Daily review — %d/%d actions complete (%d%%). Remaining: %s. Streak: %d days.',
                $done,
                count($today),
                $rate,
                $remaining ? implode('; ', $remaining) : 'nothing',
                (int) ($state['profile']['streak'] ?? 0)
            );
        }

        if (str_contains($q, 'productiv') || str_contains($q, 'time') || str_contains($q, 'save')) {
            return sprintf(
                'Today\'s completion rate is %d%%. Highest leverage: finish linked actions before orphan tasks. Ask for a daily review anytime.',
                $rate
            );
        }

        $onTrack = count(array_filter($state['goals'] ?? [], static fn ($g) => ($g['status'] ?? '') === 'on_track'));
        return sprintf(
            'I read your system as %d goals on track, %d at risk. Ask what to focus on, what\'s slipping, or request a daily review.',
            $onTrack,
            count($atRisk)
        );
    }

    private function ruleBriefing(array $state): array
    {
        $today = $state['dailyActions'] ?? [];
        $rate = $this->completionRate($today);
        $atRisk = array_values(array_filter($state['goals'] ?? [], static fn ($g) => ($g['status'] ?? '') === 'at_risk'));
        $now = date('c');
        $insights = [];

        $insights[] = [
            'id' => 'brief-focus-' . time(),
            'type' => 'focus',
            'title' => $rate < 50 ? 'Finish one hard thing first' : 'Keep momentum on linked work',
            'body' => $rate < 50
                ? 'Completion is under half for today. Pick the highest-leverage incomplete action and close it.'
                : 'You\'re moving. Protect remaining incomplete actions from distraction.',
            'actionLabel' => 'Open Today',
            'createdAt' => $now,
        ];

        if ($atRisk) {
            $insights[] = [
                'id' => 'brief-warn-' . time(),
                'type' => 'warning',
                'title' => $atRisk[0]['title'] . ' needs attention',
                'body' => 'Status is at risk. Take one concrete action toward "' . ($atRisk[0]['target'] ?? 'the target') . '" today.',
                'actionLabel' => 'View goal',
                'createdAt' => $now,
            ];
        }

        $streak = (int) ($state['profile']['streak'] ?? 0);
        if ($streak >= 7) {
            $insights[] = [
                'id' => 'brief-win-' . time(),
                'type' => 'win',
                'title' => $streak . '-day streak is working',
                'body' => 'Consistency is compounding. Keep tomorrow\'s list short enough that finishing is inevitable.',
                'createdAt' => $now,
            ];
        }

        return $insights;
    }

    private function completionRate(array $actions): int
    {
        if (!$actions) {
            return 0;
        }
        $done = count(array_filter($actions, static fn ($a) => ($a['status'] ?? '') === 'completed'));
        return (int) round(($done / count($actions)) * 100);
    }

    private function findGoal(array $state, string $id): ?array
    {
        foreach ($state['goals'] ?? [] as $goal) {
            if (($goal['id'] ?? '') === $id) {
                return $goal;
            }
        }
        return null;
    }
}
