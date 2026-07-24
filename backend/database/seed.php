<?php

declare(strict_types=1);

/**
 * CLI: php database/seed.php
 * Loads seed-data.json into SQLite/MySQL.
 */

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

use Lumen\Database;
use Lumen\Repositories\StateRepository;

$seedPath = __DIR__ . '/seed-data.json';
if (!is_file($seedPath)) {
    fwrite(STDERR, "Missing seed-data.json. Run: npm run seed:api\n");
    exit(1);
}

$seed = json_decode((string) file_get_contents($seedPath), true);
if (!is_array($seed)) {
    fwrite(STDERR, "Invalid seed JSON\n");
    exit(1);
}

$pdo = Database::pdo($config);
$repo = new StateRepository($pdo);
$repo->migrate();
$repo->replaceState($seed);

echo "Seeded Lumen database successfully.\n";
echo "Driver: {$config['db']['driver']}\n";
