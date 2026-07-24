<?php

declare(strict_types=1);

namespace Lumen;

/**
 * AI client for Lumen advisor.
 * Supports Google Gemini (default free) + OpenAI-compatible APIs (Groq, OpenRouter).
 * Works on Hostinger shared hosting via cURL.
 */
final class LlmClient
{
    public function __construct(private array $config)
    {
    }

    public function enabled(): bool
    {
        $provider = strtolower((string) ($this->config['provider'] ?? 'none'));
        $key = trim((string) ($this->config['api_key'] ?? ''));
        return $provider !== 'none' && $provider !== '' && $key !== '';
    }

    public function status(): array
    {
        return [
            'enabled' => $this->enabled(),
            'provider' => $this->config['provider'] ?? 'none',
            'model' => $this->config['model'] ?? null,
            'hasKey' => trim((string) ($this->config['api_key'] ?? '')) !== '',
        ];
    }

    /**
     * @param list<array{role:string,content:string}> $messages
     */
    public function chat(array $messages, int $maxTokens = 500): ?string
    {
        if (!$this->enabled()) {
            return null;
        }

        $provider = strtolower((string) ($this->config['provider'] ?? 'gemini'));

        if ($provider === 'gemini') {
            return $this->chatGemini($messages, $maxTokens);
        }

        return $this->chatOpenAiCompatible($messages, $maxTokens);
    }

    /**
     * @param list<array{role:string,content:string}> $messages
     */
    private function chatGemini(array $messages, int $maxTokens): ?string
    {
        $model = (string) ($this->config['model'] ?? 'gemini-2.0-flash');
        $key = urlencode((string) $this->config['api_key']);
        $custom = trim((string) ($this->config['base_url'] ?? ''));
        $base = $custom !== ''
            ? rtrim($custom, '/')
            : 'https://generativelanguage.googleapis.com/v1beta';
        $url = "{$base}/models/{$model}:generateContent?key={$key}";

        $systemParts = [];
        $contents = [];

        foreach ($messages as $msg) {
            $role = $msg['role'] ?? 'user';
            $text = trim((string) ($msg['content'] ?? ''));
            if ($text === '') {
                continue;
            }
            if ($role === 'system') {
                $systemParts[] = ['text' => $text];
                continue;
            }
            $contents[] = [
                'role' => $role === 'assistant' ? 'model' : 'user',
                'parts' => [['text' => $text]],
            ];
        }

        if (!$contents) {
            return null;
        }

        $payload = [
            'contents' => $contents,
            'generationConfig' => [
                'temperature' => (float) ($this->config['temperature'] ?? 0.5),
                'maxOutputTokens' => $maxTokens,
            ],
        ];
        if ($systemParts) {
            $payload['system_instruction'] = ['parts' => $systemParts];
        }

        $raw = $this->request($url, $payload, ['Content-Type: application/json']);
        if ($raw === null) {
            return null;
        }

        $data = json_decode($raw, true);
        if (!is_array($data)) {
            return null;
        }

        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
        if (!is_string($text) || trim($text) === '') {
            return null;
        }

        return trim($text);
    }

    /**
     * @param list<array{role:string,content:string}> $messages
     */
    private function chatOpenAiCompatible(array $messages, int $maxTokens): ?string
    {
        $url = rtrim($this->baseUrlOpenAi(), '/') . '/chat/completions';
        $payload = [
            'model' => $this->config['model'] ?? 'llama-3.1-8b-instant',
            'messages' => $messages,
            'temperature' => (float) ($this->config['temperature'] ?? 0.5),
            'max_tokens' => $maxTokens,
        ];

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $this->config['api_key'],
        ];

        if (($this->config['provider'] ?? '') === 'openrouter') {
            $headers[] = 'HTTP-Referer: https://lumen.app';
            $headers[] = 'X-Title: Lumen Advisor';
        }

        $raw = $this->request($url, $payload, $headers);
        if ($raw === null) {
            return null;
        }

        $data = json_decode($raw, true);
        if (!is_array($data)) {
            return null;
        }

        $content = $data['choices'][0]['message']['content'] ?? null;
        if (!is_string($content) || trim($content) === '') {
            return null;
        }

        return trim($content);
    }

    private function baseUrlOpenAi(): string
    {
        $custom = trim((string) ($this->config['base_url'] ?? ''));
        if ($custom !== '') {
            return $custom;
        }

        return match (strtolower((string) ($this->config['provider'] ?? 'groq'))) {
            'openrouter' => 'https://openrouter.ai/api/v1',
            'openai' => 'https://api.openai.com/v1',
            default => 'https://api.groq.com/openai/v1',
        };
    }

    private function request(string $url, array $payload, array $headers): ?string
    {
        $timeout = (int) ($this->config['timeout'] ?? 45);
        $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($body === false) {
            return null;
        }

        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => $headers,
                CURLOPT_POSTFIELDS => $body,
                CURLOPT_TIMEOUT => $timeout,
                CURLOPT_CONNECTTIMEOUT => 10,
            ]);
            $raw = curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($raw === false || $code >= 400) {
                return null;
            }
            return (string) $raw;
        }

        $headerLines = implode("\r\n", $headers);
        $context = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => $headerLines,
                'content' => $body,
                'timeout' => $timeout,
                'ignore_errors' => true,
            ],
        ]);
        $raw = @file_get_contents($url, false, $context);
        if ($raw === false) {
            return null;
        }
        return $raw;
    }
}
