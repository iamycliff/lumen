<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/src/Env.php';

use Lumen\Env;

Env::load(dirname(__DIR__) . '/.env');

/**
 * Lumen API config.
 * SQLite by default (zero setup). For Hostinger MySQL, set driver to mysql.
 * AI: set LUMEN_AI_API_KEY (Google Gemini free tier recommended).
 */
return [
    'app_name' => 'Lumen API',
    'debug' => (Env::get('LUMEN_DEBUG', 'true') === 'true'),
    'cors_origin' => Env::get('LUMEN_CORS_ORIGIN', '*'),

    // Demo login (override with env on Hostinger)
    'auth' => [
        'email' => Env::get('LUMEN_AUTH_EMAIL', 'clifford@lumen.app'),
        'password' => Env::get('LUMEN_AUTH_PASSWORD', 'lumen'),
        'name' => Env::get('LUMEN_AUTH_NAME', 'Clifford'),
    ],

    /**
     * Free AI for advisor (server-side only — never expose the key to the browser).
     * Recommended: Google Gemini → https://aistudio.google.com/apikey
     * Alternatives: openrouter, groq, openai-compatible base_url.
     */
    'ai' => [
        'provider' => Env::get('LUMEN_AI_PROVIDER', 'gemini'), // gemini | openrouter | groq | openai | none
        'api_key' => Env::get('LUMEN_AI_API_KEY')
            ?: Env::get('GEMINI_API_KEY')
            ?: Env::get('GROQ_API_KEY')
            ?: '',
        'model' => Env::get('LUMEN_AI_MODEL', 'gemini-2.0-flash'),
        'base_url' => Env::get('LUMEN_AI_BASE_URL', ''), // optional override
        'temperature' => (float) (Env::get('LUMEN_AI_TEMPERATURE', '0.5')),
        'timeout' => (int) (Env::get('LUMEN_AI_TIMEOUT', '45')),
    ],

    // sqlite | mysql
    'db' => [
        'driver' => Env::get('LUMEN_DB_DRIVER', 'sqlite'),
        'sqlite_path' => dirname(__DIR__) . '/storage/lumen.sqlite',

        // Hostinger / MySQL
        'mysql' => [
            'host' => Env::get('LUMEN_DB_HOST', '127.0.0.1'),
            'port' => Env::get('LUMEN_DB_PORT', '3306'),
            'database' => Env::get('LUMEN_DB_NAME', 'lumen'),
            'username' => Env::get('LUMEN_DB_USER', 'root'),
            'password' => Env::get('LUMEN_DB_PASS', ''),
            'charset' => 'utf8mb4',
        ],
    ],
];
