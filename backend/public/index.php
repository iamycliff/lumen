<?php

declare(strict_types=1);

$config = require dirname(__DIR__) . '/config/config.php';

spl_autoload_register(static function (string $class): void {
    $prefix = 'Lumen\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $path = dirname(__DIR__) . '/src/' . str_replace('\\', '/', $relative) . '.php';
    if (is_file($path)) {
        require $path;
    }
});

use Lumen\AdvisorService;
use Lumen\Controllers\ApiController;
use Lumen\Database;
use Lumen\LlmClient;
use Lumen\Repositories\StateRepository;
use Lumen\Repositories\UserRepository;
use Lumen\Router;

header('Access-Control-Allow-Origin: ' . ($config['cors_origin'] ?? '*'));
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$pdo = Database::pdo($config);
$repo = new StateRepository($pdo);
$users = new UserRepository($pdo);
$repo->migrate();
$users->ensureDemoUser($config['auth'] ?? []);

if ($repo->isEmpty()) {
    $seedPath = dirname(__DIR__) . '/database/seed-data.json';
    if (is_file($seedPath)) {
        $seed = json_decode((string) file_get_contents($seedPath), true);
        if (is_array($seed)) {
            $repo->replaceState($seed);
        }
    }
}

$llm = new LlmClient($config['ai'] ?? []);
$api = new ApiController($repo, new AdvisorService($llm), $config, $users);
$router = new Router();

$router->get('/', [$api, 'health']);
$router->get('/health', [$api, 'health']);
$router->get('/advisor/status', [$api, 'advisorStatus']);
$router->post('/auth/login', [$api, 'login']);
$router->post('/auth/signup', [$api, 'signup']);
$router->get('/state', [$api, 'getState']);
$router->put('/state', [$api, 'putState']);
$router->patch('/profile', [$api, 'patchProfile']);
$router->post('/tasks', [$api, 'createTask']);
$router->patch('/tasks/{id}', [$api, 'updateTask']);
$router->delete('/tasks/{id}', [$api, 'deleteTask']);
$router->post('/objectives', [$api, 'createObjective']);
$router->patch('/objectives/{id}', [$api, 'updateObjective']);
$router->delete('/objectives/{id}', [$api, 'deleteObjective']);
$router->patch('/actions/{id}', [$api, 'updateAction']);
$router->post('/advisor/ask', [$api, 'askAdvisor']);
$router->post('/advisor/briefing', [$api, 'refreshBriefing']);
$router->post('/reset', [$api, 'resetDemo']);

$router->dispatch($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI'] ?? '/');
