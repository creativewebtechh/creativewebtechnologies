<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Config
{
    public static function get(string $key, string $default = ''): string
    {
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
