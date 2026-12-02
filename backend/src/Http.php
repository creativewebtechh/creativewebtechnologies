<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Http
{
    public static function json(array $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function body(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || $raw === '') {
            return [];
        }
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }

    public static function file(string $data, string $mime, string $filename, bool $inline = true): never
    {
        $filename = preg_replace('/[^A-Za-z0-9._-]+/', '-', basename(str_replace('\\', '/', $filename))) ?: 'download.pdf';
        $mime = preg_match('#^[a-z0-9.+-]+/[a-z0-9.+-]+$#i', $mime) === 1 ? $mime : 'application/octet-stream';

        http_response_code(200);
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . strlen($data));
        header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . $filename . '"');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, max-age=0, must-revalidate');
        echo $data;
        exit;
    }

    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    public static function path(): string
    {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $path = preg_replace('#^/api/?#', '', $uri) ?: '';
        return '/' . trim($path, '/');
    }

    public static function query(string $key, string $default = ''): string
    {
        $value = $_GET[$key] ?? $default;
        return is_string($value) ? trim($value) : $default;
    }

    public static function fail(string $message, int $status = 400, array $errors = []): never
    {
        $payload = ['message' => $message];
        if ($errors !== []) {
            $payload['errors'] = $errors;
        }
        self::json($payload, $status);
    }

    public static function applyCors(): void
    {
        header('Access-Control-Allow-Origin: ' . Config::frontendUrl());
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: strict-origin-when-cross-origin');

        if (self::method() === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
