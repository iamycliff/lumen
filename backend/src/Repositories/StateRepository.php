<?php

declare(strict_types=1);

namespace Lumen\Repositories;

use PDO;

final class StateRepository
{
    public function __construct(private PDO $db)
    {
    }

    public function migrate(): void
    {
        $schema = file_get_contents(dirname(__DIR__, 2) . '/database/schema.sql');
        if ($schema === false) {
            throw new \RuntimeException('Missing schema.sql');
        }
        $this->db->exec($schema);
        $this->ensureTaskRepeatColumns();
    }

    private function ensureTaskRepeatColumns(): void
    {
        $existing = [];
        try {
            $rows = $this->db->query('PRAGMA table_info(tasks)')->fetchAll();
            foreach ($rows as $row) {
                $existing[$row['name']] = true;
            }
        } catch (\Throwable) {
            return;
        }

        if (!isset($existing['repeat'])) {
            $this->db->exec("ALTER TABLE tasks ADD COLUMN repeat TEXT NOT NULL DEFAULT 'none'");
        }
        if (!isset($existing['repeat_until'])) {
            $this->db->exec('ALTER TABLE tasks ADD COLUMN repeat_until TEXT NULL');
        }
    }

    public function isEmpty(): bool
    {
        $count = (int) $this->db->query('SELECT COUNT(*) FROM profile')->fetchColumn();
        return $count === 0;
    }

    public function getState(): array
    {
        $profile = $this->db->query('SELECT * FROM profile WHERE id = 1')->fetch();
        if (!$profile) {
            return [
                'profile' => [
                    'name' => 'Clifford',
                    'email' => 'clifford@lumen.app',
                    'streak' => 0,
                    'avatarUrl' => '/clifford-avatar.png',
                ],
                'goals' => [],
                'objectives' => [],
                'milestones' => [],
                'tasks' => [],
                'dailyActions' => [],
                'insights' => [],
                'advisorMessages' => [],
                'progressSeries' => [],
            ];
        }

        return [
            'profile' => [
                'name' => $profile['name'],
                'email' => $profile['email'],
                'streak' => (int) $profile['streak'],
                'avatarUrl' => $profile['avatar_url'],
            ],
            'goals' => array_map([$this, 'mapGoal'], $this->db->query('SELECT * FROM goals ORDER BY start_date')->fetchAll()),
            'objectives' => array_map([$this, 'mapObjective'], $this->db->query('SELECT * FROM objectives ORDER BY created_at DESC')->fetchAll()),
            'milestones' => array_map([$this, 'mapMilestone'], $this->db->query('SELECT * FROM milestones')->fetchAll()),
            'tasks' => array_map([$this, 'mapTask'], $this->db->query('SELECT * FROM tasks ORDER BY due_date')->fetchAll()),
            'dailyActions' => array_map([$this, 'mapAction'], $this->db->query('SELECT * FROM daily_actions ORDER BY date DESC')->fetchAll()),
            'insights' => array_map([$this, 'mapInsight'], $this->db->query('SELECT * FROM insights ORDER BY created_at DESC')->fetchAll()),
            'advisorMessages' => array_map([$this, 'mapMessage'], $this->db->query('SELECT * FROM advisor_messages ORDER BY created_at ASC')->fetchAll()),
            'progressSeries' => array_map(static function (array $row): array {
                return [
                    'month' => $row['month'],
                    'completed' => (int) $row['completed'],
                    'planned' => (int) $row['planned'],
                ];
            }, $this->db->query('SELECT * FROM progress_series ORDER BY sort_order ASC')->fetchAll()),
        ];
    }

    public function replaceState(array $state): void
    {
        $this->db->beginTransaction();
        try {
            $this->db->exec('DELETE FROM progress_series');
            $this->db->exec('DELETE FROM advisor_messages');
            $this->db->exec('DELETE FROM insights');
            $this->db->exec('DELETE FROM daily_actions');
            $this->db->exec('DELETE FROM tasks');
            $this->db->exec('DELETE FROM milestones');
            $this->db->exec('DELETE FROM objectives');
            $this->db->exec('DELETE FROM goals');
            $this->db->exec('DELETE FROM profile');

            $this->upsertProfile($state['profile'] ?? []);
            foreach ($state['goals'] ?? [] as $goal) {
                $this->upsertGoal($goal);
            }
            foreach ($state['objectives'] ?? [] as $obj) {
                $this->upsertObjective($obj);
            }
            foreach ($state['milestones'] ?? [] as $m) {
                $this->upsertMilestone($m);
            }
            foreach ($state['tasks'] ?? [] as $t) {
                $this->upsertTask($t);
            }
            foreach ($state['dailyActions'] ?? [] as $a) {
                $this->upsertAction($a);
            }
            foreach ($state['insights'] ?? [] as $i) {
                $this->upsertInsight($i);
            }
            foreach ($state['advisorMessages'] ?? [] as $m) {
                $this->upsertMessage($m);
            }
            $order = 0;
            foreach ($state['progressSeries'] ?? [] as $p) {
                $stmt = $this->db->prepare('INSERT INTO progress_series (month, completed, planned, sort_order) VALUES (?, ?, ?, ?)');
                $stmt->execute([$p['month'], $p['completed'], $p['planned'], $order++]);
            }

            $this->db->commit();
        } catch (\Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function upsertProfile(array $profile): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO profile (id, name, email, streak, avatar_url, updated_at)
             VALUES (1, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               name = excluded.name,
               email = excluded.email,
               streak = excluded.streak,
               avatar_url = excluded.avatar_url,
               updated_at = excluded.updated_at'
        );
        $stmt->execute([
            $profile['name'] ?? 'Clifford',
            $profile['email'] ?? 'clifford@lumen.app',
            (int) ($profile['streak'] ?? 0),
            $profile['avatarUrl'] ?? '/clifford-avatar.png',
            date('c'),
        ]);
    }

    public function upsertGoal(array $g): void
    {
        $mr = $g['measurableResult'] ?? [];
        $stmt = $this->db->prepare(
            'INSERT INTO goals (
                id, title, description, sphere, year, status, start_date, end_date,
                objective, target, expected_outcome, metric, metric_current, metric_target, metric_unit, progress
             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                title=excluded.title, description=excluded.description, sphere=excluded.sphere,
                year=excluded.year, status=excluded.status, start_date=excluded.start_date,
                end_date=excluded.end_date, objective=excluded.objective, target=excluded.target,
                expected_outcome=excluded.expected_outcome, metric=excluded.metric,
                metric_current=excluded.metric_current, metric_target=excluded.metric_target,
                metric_unit=excluded.metric_unit, progress=excluded.progress'
        );
        $stmt->execute([
            $g['id'],
            $g['title'],
            $g['description'] ?? '',
            $g['sphere'],
            (int) ($g['year'] ?? date('Y')),
            $g['status'],
            $g['startDate'],
            $g['endDate'],
            $g['objective'] ?? '',
            $g['target'] ?? '',
            $g['expectedOutcome'] ?? '',
            $mr['metric'] ?? '',
            (float) ($mr['current'] ?? 0),
            (float) ($mr['target'] ?? 0),
            $mr['unit'] ?? '',
            (float) ($g['progress'] ?? 0),
        ]);
    }

    public function upsertObjective(array $o): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO objectives (
                id, horizon, goal_id, title, objective, target, expected_outcome, measurable_result,
                sphere, status, progress, period_label, start_date, end_date, created_at
             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                horizon=excluded.horizon, goal_id=excluded.goal_id, title=excluded.title,
                objective=excluded.objective, target=excluded.target, expected_outcome=excluded.expected_outcome,
                measurable_result=excluded.measurable_result, sphere=excluded.sphere, status=excluded.status,
                progress=excluded.progress, period_label=excluded.period_label, start_date=excluded.start_date,
                end_date=excluded.end_date'
        );
        $stmt->execute([
            $o['id'],
            $o['horizon'],
            $o['goalId'] ?? null,
            $o['title'],
            $o['objective'] ?? '',
            $o['target'] ?? '',
            $o['expectedOutcome'] ?? '',
            $o['measurableResult'] ?? '',
            $o['sphere'],
            $o['status'],
            (float) ($o['progress'] ?? 0),
            $o['periodLabel'] ?? '',
            $o['startDate'],
            $o['endDate'],
            $o['createdAt'] ?? date('c'),
        ]);
    }

    public function deleteObjective(string $id): void
    {
        $stmt = $this->db->prepare('DELETE FROM objectives WHERE id = ?');
        $stmt->execute([$id]);
    }

    public function upsertMilestone(array $m): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO milestones (id, goal_id, title, description, due_date, status, progress)
             VALUES (?,?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                goal_id=excluded.goal_id, title=excluded.title, description=excluded.description,
                due_date=excluded.due_date, status=excluded.status, progress=excluded.progress'
        );
        $stmt->execute([
            $m['id'],
            $m['goalId'],
            $m['title'],
            $m['description'] ?? '',
            $m['dueDate'],
            $m['status'],
            (float) ($m['progress'] ?? 0),
        ]);
    }

    public function upsertTask(array $t): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO tasks (
                id, milestone_id, goal_id, objective_id, title, description, objective, target,
                expected_outcome, measurable_result, due_date, status, priority, completed_at,
                estimated_minutes, created_at, repeat, repeat_until
             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                milestone_id=excluded.milestone_id, goal_id=excluded.goal_id, objective_id=excluded.objective_id,
                title=excluded.title, description=excluded.description, objective=excluded.objective,
                target=excluded.target, expected_outcome=excluded.expected_outcome,
                measurable_result=excluded.measurable_result, due_date=excluded.due_date,
                status=excluded.status, priority=excluded.priority, completed_at=excluded.completed_at,
                estimated_minutes=excluded.estimated_minutes,
                repeat=excluded.repeat, repeat_until=excluded.repeat_until'
        );
        $stmt->execute([
            $t['id'],
            $t['milestoneId'] ?? null,
            $t['goalId'],
            $t['objectiveId'] ?? null,
            $t['title'],
            $t['description'] ?? '',
            $t['objective'] ?? '',
            $t['target'] ?? '',
            $t['expectedOutcome'] ?? '',
            $t['measurableResult'] ?? '',
            $t['dueDate'],
            $t['status'],
            $t['priority'] ?? 'medium',
            $t['completedAt'] ?? null,
            (int) ($t['estimatedMinutes'] ?? 30),
            $t['createdAt'] ?? date('c'),
            $t['repeat'] ?? 'none',
            $t['repeatUntil'] ?? null,
        ]);
    }

    public function deleteTask(string $id): void
    {
        $this->db->prepare('DELETE FROM daily_actions WHERE task_id = ?')->execute([$id]);
        $this->db->prepare('DELETE FROM tasks WHERE id = ?')->execute([$id]);
    }

    public function upsertAction(array $a): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO daily_actions (id, task_id, goal_id, title, date, status, completed_at, notes, sphere)
             VALUES (?,?,?,?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                task_id=excluded.task_id, goal_id=excluded.goal_id, title=excluded.title,
                date=excluded.date, status=excluded.status, completed_at=excluded.completed_at,
                notes=excluded.notes, sphere=excluded.sphere'
        );
        $stmt->execute([
            $a['id'],
            $a['taskId'],
            $a['goalId'],
            $a['title'],
            $a['date'],
            $a['status'],
            $a['completedAt'] ?? null,
            $a['notes'] ?? null,
            $a['sphere'],
        ]);
    }

    public function upsertInsight(array $i): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO insights (id, type, title, body, action_label, created_at)
             VALUES (?,?,?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                type=excluded.type, title=excluded.title, body=excluded.body,
                action_label=excluded.action_label, created_at=excluded.created_at'
        );
        $stmt->execute([
            $i['id'],
            $i['type'],
            $i['title'],
            $i['body'],
            $i['actionLabel'] ?? null,
            $i['createdAt'] ?? date('c'),
        ]);
    }

    public function replaceInsights(array $insights): void
    {
        $this->db->exec('DELETE FROM insights');
        foreach ($insights as $i) {
            $this->upsertInsight($i);
        }
    }

    public function upsertMessage(array $m): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO advisor_messages (id, role, content, created_at)
             VALUES (?,?,?,?)
             ON CONFLICT(id) DO UPDATE SET
                role=excluded.role, content=excluded.content, created_at=excluded.created_at'
        );
        $stmt->execute([
            $m['id'],
            $m['role'],
            $m['content'],
            $m['createdAt'] ?? date('c'),
        ]);
    }

    public function appendMessages(array $messages): void
    {
        foreach ($messages as $m) {
            $this->upsertMessage($m);
        }
    }

    private function mapGoal(array $r): array
    {
        return [
            'id' => $r['id'],
            'title' => $r['title'],
            'description' => $r['description'],
            'sphere' => $r['sphere'],
            'year' => (int) $r['year'],
            'status' => $r['status'],
            'startDate' => $r['start_date'],
            'endDate' => $r['end_date'],
            'objective' => $r['objective'],
            'target' => $r['target'],
            'expectedOutcome' => $r['expected_outcome'],
            'measurableResult' => [
                'metric' => $r['metric'],
                'current' => (float) $r['metric_current'],
                'target' => (float) $r['metric_target'],
                'unit' => $r['metric_unit'],
            ],
            'progress' => (float) $r['progress'],
        ];
    }

    private function mapObjective(array $r): array
    {
        return [
            'id' => $r['id'],
            'horizon' => $r['horizon'],
            'goalId' => $r['goal_id'] ?: null,
            'title' => $r['title'],
            'objective' => $r['objective'],
            'target' => $r['target'],
            'expectedOutcome' => $r['expected_outcome'],
            'measurableResult' => $r['measurable_result'],
            'sphere' => $r['sphere'],
            'status' => $r['status'],
            'progress' => (float) $r['progress'],
            'periodLabel' => $r['period_label'],
            'startDate' => $r['start_date'],
            'endDate' => $r['end_date'],
            'createdAt' => $r['created_at'],
        ];
    }

    private function mapMilestone(array $r): array
    {
        return [
            'id' => $r['id'],
            'goalId' => $r['goal_id'],
            'title' => $r['title'],
            'description' => $r['description'],
            'dueDate' => $r['due_date'],
            'status' => $r['status'],
            'progress' => (float) $r['progress'],
        ];
    }

    private function mapTask(array $r): array
    {
        return [
            'id' => $r['id'],
            'milestoneId' => $r['milestone_id'] ?: null,
            'goalId' => $r['goal_id'],
            'objectiveId' => $r['objective_id'] ?: null,
            'title' => $r['title'],
            'description' => $r['description'],
            'objective' => $r['objective'],
            'target' => $r['target'],
            'expectedOutcome' => $r['expected_outcome'],
            'measurableResult' => $r['measurable_result'],
            'dueDate' => $r['due_date'],
            'status' => $r['status'],
            'priority' => $r['priority'],
            'completedAt' => $r['completed_at'] ?: null,
            'estimatedMinutes' => (int) $r['estimated_minutes'],
            'createdAt' => $r['created_at'],
            'repeat' => $r['repeat'] ?? 'none',
            'repeatUntil' => $r['repeat_until'] ?? null,
        ];
    }

    private function mapAction(array $r): array
    {
        return [
            'id' => $r['id'],
            'taskId' => $r['task_id'],
            'goalId' => $r['goal_id'],
            'title' => $r['title'],
            'date' => $r['date'],
            'status' => $r['status'],
            'completedAt' => $r['completed_at'] ?: null,
            'notes' => $r['notes'] ?: null,
            'sphere' => $r['sphere'],
        ];
    }

    private function mapInsight(array $r): array
    {
        return [
            'id' => $r['id'],
            'type' => $r['type'],
            'title' => $r['title'],
            'body' => $r['body'],
            'actionLabel' => $r['action_label'] ?: null,
            'createdAt' => $r['created_at'],
        ];
    }

    private function mapMessage(array $r): array
    {
        return [
            'id' => $r['id'],
            'role' => $r['role'],
            'content' => $r['content'],
            'createdAt' => $r['created_at'],
        ];
    }
}
