<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Config
{
    private static array $overrides = [];

    public static function setOverrides(array $values): void
    {
        self::$overrides = [];

        foreach ($values as $key => $value) {
            if (!is_string($key) || !is_scalar($value)) {
                continue;
            }

            $normalized = trim((string) $value);
            if ($normalized !== '') {
                self::$overrides[strtoupper($key)] = $normalized;
            }
        }
    }

    public static function get(string $key, string $default = ''): string
    {
        $normalized = strtoupper($key);
        if (array_key_exists($normalized, self::$overrides)) {
            return self::$overrides[$normalized];
        }

        return Env::get($key, $default);
    }

    public static function frontendUrl(): string
    {
        return rtrim(self::get('FRONTEND_URL', 'http://localhost:3000'), '/');
    }

    public static function isProduction(): bool
    {
        return self::get('APP_ENV', 'local') === 'production';
    }
}
