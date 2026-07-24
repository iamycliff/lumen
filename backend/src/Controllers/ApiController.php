<?php

declare(strict_types=1);

namespace Lumen\Controllers;

use Lumen\AdvisorService;
use Lumen\Repositories\StateRepository;
use Lumen\Repositories\UserRepository;
use Lumen\Response;

final class ApiController
{
    public function __construct(
        private StateRepository $repo,
        private AdvisorService $advisor,
        private array $config = [],
        private ?UserRepository $users = null,
    ) {
    }

    public function health(): void
    {
        Response::json([
            'ok' => true,
            'service' => 'lumen-api',
            'time' => date('c'),
        ]);
    }

    public function signup(): void
    {
        if (!$this->users) {
            Response::error('Signup is unavailable', 503);
        }

        $body = $this->jsonBody();
        $name = trim((string) ($body['name'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($name === '' || $email === '' || $password === '') {
            Response::error('Name, email, and password are required', 400);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Enter a valid email address', 400);
        }
        if (strlen($password) < 6) {
            Response::error('Password must be at least 6 characters', 400);
        }
        if ($this->users->findByEmail($email)) {
            Response::error('An account with that email already exists', 409);
        }

        try {
            $user = $this->users->create([
                'name' => $name,
                'email' => $email,
                'password' => $password,
                'avatarUrl' => '/clifford-avatar.png',
            ]);
        } catch (\Throwable $e) {
            Response::error('Could not create account', 500);
        }

        $this->syncProfileFromUser($user);

        Response::json([
            'ok' => true,
            'session' => [
                'userId' => $user['id'],
                'email' => $user['email'],
                'name' => $user['name'],
                'loggedInAt' => date('c'),
            ],
            'profile' => $this->repo->getState()['profile'],
            'user' => $user,
        ], 201);
    }

    public function login(): void
    {
        $body = $this->jsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');

        if ($email === '' || $password === '') {
            Response::error('Email and password are required', 400);
        }

        // Prefer registered users
        if ($this->users) {
            $row = $this->users->findByEmail($email);
            if ($row && $this->users->verifyPassword($row, $password)) {
                $user = $this->users->publicUser($row);
                $this->syncProfileFromUser($user);
                Response::json([
                    'ok' => true,
                    'session' => [
                        'userId' => $user['id'],
                        'email' => $user['email'],
                        'name' => $user['name'],
                        'loggedInAt' => date('c'),
                    ],
                    'profile' => $this->repo->getState()['profile'],
                    'user' => $user,
                ]);
            }
            if ($row) {
                Response::error('Wrong email or password.', 401);
            }
        }

        // Legacy demo credentials from env/config
        $auth = $this->config['auth'] ?? [];
        $expectedEmail = strtolower((string) ($auth['email'] ?? 'clifford@lumen.app'));
        $expectedPassword = (string) ($auth['password'] ?? 'lumen');
        $name = (string) ($auth['name'] ?? 'Clifford');

        if (!hash_equals($expectedEmail, $email) || !hash_equals($expectedPassword, $password)) {
            Response::error('Wrong email or password.', 401);
        }

        $profile = $this->repo->getState()['profile'] ?? [
            'name' => $name,
            'email' => $expectedEmail,
        ];

        Response::json([
            'ok' => true,
            'session' => [
                'userId' => 'user-demo',
                'email' => $profile['email'] ?? $expectedEmail,
                'name' => $profile['name'] ?? $name,
                'loggedInAt' => date('c'),
            ],
            'profile' => $profile,
        ]);
    }

    private function syncProfileFromUser(array $user): void
    {
        $state = $this->repo->getState();
        $profile = array_merge($state['profile'] ?? [], [
            'name' => $user['name'],
            'email' => $user['email'],
            'avatarUrl' => $user['avatarUrl'] ?? ($state['profile']['avatarUrl'] ?? '/clifford-avatar.png'),
        ]);
        $this->repo->upsertProfile($profile);
    }

    public function getState(): void
    {
        Response::json($this->repo->getState());
    }

    public function putState(): void
    {
        $body = $this->jsonBody();
        if (!$body) {
            Response::error('Invalid JSON body');
        }
        $this->repo->replaceState($body);
        Response::json($this->repo->getState());
    }

    public function patchProfile(): void
    {
        $body = $this->jsonBody();
        $state = $this->repo->getState();
        $state['profile'] = array_merge($state['profile'], $body);
        $this->repo->upsertProfile($state['profile']);
        Response::json(['profile' => $state['profile']]);
    }

    public function createTask(): void
    {
        $body = $this->jsonBody();
        if (empty($body['title']) || empty($body['goalId']) || empty($body['dueDate'])) {
            Response::error('title, goalId, and dueDate are required');
        }
        $state = $this->repo->getState();
        $goal = null;
        foreach ($state['goals'] as $g) {
            if ($g['id'] === $body['goalId']) {
                $goal = $g;
                break;
            }
        }
        $task = [
            'id' => $body['id'] ?? ('t-' . round(microtime(true) * 1000)),
            'milestoneId' => $body['milestoneId'] ?? null,
            'goalId' => $body['goalId'],
            'objectiveId' => $body['objectiveId'] ?? null,
            'title' => trim($body['title']),
            'description' => trim($body['description'] ?? ''),
            'objective' => trim($body['objective'] ?? ($goal['objective'] ?? '')),
            'target' => trim($body['target'] ?? ($goal['target'] ?? '')),
            'expectedOutcome' => trim($body['expectedOutcome'] ?? ($goal['expectedOutcome'] ?? '')),
            'measurableResult' => trim($body['measurableResult'] ?? ''),
            'dueDate' => $body['dueDate'],
            'status' => $body['status'] ?? 'not_started',
            'priority' => $body['priority'] ?? 'medium',
            'estimatedMinutes' => (int) ($body['estimatedMinutes'] ?? 30),
            'createdAt' => $body['createdAt'] ?? date('c'),
            'completedAt' => $body['completedAt'] ?? null,
            'repeat' => $body['repeat'] ?? 'none',
            'repeatUntil' => $body['repeatUntil'] ?? null,
        ];
        $this->repo->upsertTask($task);
        Response::json(['task' => $task], 201);
    }

    public function updateTask(string $id): void
    {
        $body = $this->jsonBody();
        $state = $this->repo->getState();
        $task = null;
        foreach ($state['tasks'] as $t) {
            if ($t['id'] === $id) {
                $task = $t;
                break;
            }
        }
        if (!$task) {
            Response::error('Task not found', 404);
        }
        $task = array_merge($task, $body);
        if (($body['status'] ?? null) === 'completed' && empty($task['completedAt'])) {
            $task['completedAt'] = date('c');
        }
        if (isset($body['status']) && $body['status'] !== 'completed') {
            $task['completedAt'] = null;
        }
        $this->repo->upsertTask($task);
        Response::json(['task' => $task]);
    }

    public function deleteTask(string $id): void
    {
        $this->repo->deleteTask($id);
        Response::json(['ok' => true]);
    }

    public function createObjective(): void
    {
        $body = $this->jsonBody();
        if (empty($body['title']) || empty($body['horizon']) || empty($body['objective'])) {
            Response::error('title, horizon, and objective are required');
        }
        $obj = [
            'id' => 'obj-' . round(microtime(true) * 1000),
            'horizon' => $body['horizon'],
            'goalId' => $body['goalId'] ?? null,
            'title' => trim($body['title']),
            'objective' => trim($body['objective']),
            'target' => trim($body['target'] ?? ''),
            'expectedOutcome' => trim($body['expectedOutcome'] ?? ''),
            'measurableResult' => trim($body['measurableResult'] ?? ''),
            'sphere' => $body['sphere'] ?? 'work',
            'status' => 'not_started',
            'progress' => 0,
            'periodLabel' => trim($body['periodLabel'] ?? ''),
            'startDate' => $body['startDate'] ?? date('Y-m-d'),
            'endDate' => $body['endDate'] ?? date('Y-m-d'),
            'createdAt' => date('c'),
        ];
        $this->repo->upsertObjective($obj);
        Response::json(['objective' => $obj], 201);
    }

    public function updateObjective(string $id): void
    {
        $body = $this->jsonBody();
        $state = $this->repo->getState();
        $obj = null;
        foreach ($state['objectives'] as $o) {
            if ($o['id'] === $id) {
                $obj = $o;
                break;
            }
        }
        if (!$obj) {
            Response::error('Objective not found', 404);
        }
        $obj = array_merge($obj, $body);
        $this->repo->upsertObjective($obj);
        Response::json(['objective' => $obj]);
    }

    public function deleteObjective(string $id): void
    {
        $this->repo->deleteObjective($id);
        Response::json(['ok' => true]);
    }

    public function updateAction(string $id): void
    {
        $body = $this->jsonBody();
        $state = $this->repo->getState();
        $action = null;
        foreach ($state['dailyActions'] as $a) {
            if ($a['id'] === $id) {
                $action = $a;
                break;
            }
        }
        if (!$action) {
            Response::error('Action not found', 404);
        }
        $action = array_merge($action, $body);
        if (($body['status'] ?? null) === 'completed') {
            $action['completedAt'] = $action['completedAt'] ?? date('c');
        }
        if (isset($body['status']) && $body['status'] !== 'completed') {
            $action['completedAt'] = null;
        }
        $this->repo->upsertAction($action);

        // Sync related task if all actions done
        $related = array_values(array_filter(
            $this->repo->getState()['dailyActions'],
            static fn ($a) => $a['taskId'] === $action['taskId']
        ));
        if ($related) {
            $allDone = count(array_filter($related, static fn ($a) => $a['status'] === 'completed')) === count($related);
            foreach ($this->repo->getState()['tasks'] as $task) {
                if ($task['id'] === $action['taskId']) {
                    if ($allDone) {
                        $task['status'] = 'completed';
                        $task['completedAt'] = date('c');
                    } elseif ($task['status'] === 'completed') {
                        $task['status'] = 'in_progress';
                        $task['completedAt'] = null;
                    }
                    $this->repo->upsertTask($task);
                    break;
                }
            }
        }

        Response::json(['action' => $action]);
    }

    public function advisorStatus(): void
    {
        Response::json($this->advisor->status());
    }

    public function askAdvisor(): void
    {
        $body = $this->jsonBody();
        $query = trim($body['query'] ?? '');
        if ($query === '') {
            Response::error('query is required');
        }
        $state = $this->repo->getState();
        $result = $this->advisor->answer($state, $query);
        $answer = $result['answer'] ?? '';
        $now = date('c');
        $messages = [
            ['id' => 'u-' . $now, 'role' => 'user', 'content' => $query, 'createdAt' => $now],
            ['id' => 'a-' . $now, 'role' => 'advisor', 'content' => $answer, 'createdAt' => $now],
        ];
        $this->repo->appendMessages($messages);
        Response::json([
            'messages' => $messages,
            'answer' => $answer,
            'provider' => $result['provider'] ?? 'rules',
            'model' => $result['model'] ?? null,
        ]);
    }

    public function refreshBriefing(): void
    {
        $state = $this->repo->getState();
        $insights = $this->advisor->briefing($state);
        $this->repo->replaceInsights($insights);
        Response::json([
            'insights' => $insights,
            'provider' => $this->advisor->status()['mode'] ?? 'rules',
        ]);
    }

    public function resetDemo(): void
    {
        $seedPath = dirname(__DIR__, 2) . '/database/seed-data.json';
        if (!is_file($seedPath)) {
            Response::error('seed-data.json missing. Run: npm run seed:api', 500);
        }
        $seed = json_decode((string) file_get_contents($seedPath), true);
        if (!is_array($seed)) {
            Response::error('Invalid seed data', 500);
        }
        $this->repo->replaceState($seed);
        Response::json($this->repo->getState());
    }

    private function jsonBody(): array
    {
        $raw = file_get_contents('php://input') ?: '';
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
}
