<?php

declare(strict_types=1);

namespace Lumen;

final class Router
{
    /** @var array<string, array<string, callable>> */
    private array $routes = [];

    public function get(string $path, callable $handler): void
    {
        $this->routes['GET'][$path] = $handler;
    }

    public function post(string $path, callable $handler): void
    {
        $this->routes['POST'][$path] = $handler;
    }

    public function put(string $path, callable $handler): void
    {
        $this->routes['PUT'][$path] = $handler;
    }

    public function patch(string $path, callable $handler): void
    {
        $this->routes['PATCH'][$path] = $handler;
    }

    public function delete(string $path, callable $handler): void
    {
        $this->routes['DELETE'][$path] = $handler;
    }

    public function dispatch(string $method, string $uri): void
    {
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        $path = rtrim($path, '/') ?: '/';

        // Support /api prefix optionally
        if (str_starts_with($path, '/api')) {
            $path = substr($path, 4) ?: '/';
        }

        $handler = $this->routes[$method][$path] ?? null;

        if (!$handler) {
            // Param routes: /tasks/{id}
            foreach ($this->routes[$method] ?? [] as $route => $routeHandler) {
                $pattern = preg_replace('#\{([a-zA-Z_]+)\}#', '([^/]+)', $route);
                $pattern = '#^' . $pattern . '$#';
                if (preg_match($pattern, $path, $matches)) {
                    array_shift($matches);
                    $routeHandler(...$matches);
                    return;
                }
            }
            Response::error('Not found', 404);
        }

        $handler();
    }
}
