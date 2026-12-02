<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Settings
{
    public const FIELDS = [
        'flw_secret_key' => 'FLW_SECRET_KEY',
        'flw_secret_hash' => 'FLW_SECRET_HASH',
        'flw_currency' => 'FLW_CURRENCY',
        'flw_redirect_url' => 'FLW_REDIRECT_URL',
        'smtp_host' => 'SMTP_HOST',
        'smtp_port' => 'SMTP_PORT',
        'smtp_username' => 'SMTP_USERNAME',
        'smtp_password' => 'SMTP_PASSWORD',
        'smtp_encryption' => 'SMTP_ENCRYPTION',
        'smtp_auth' => 'SMTP_AUTH',
        'smtp_helo' => 'SMTP_HELO',
        'smtp_timeout' => 'SMTP_TIMEOUT',
        'mail_from_email' => 'MAIL_FROM_EMAIL',
        'mail_from_name' => 'MAIL_FROM_NAME',
        'contact_notification_email' => 'CONTACT_NOTIFICATION_EMAIL',
    ];

    public const SECRET_FIELDS = ['flw_secret_key', 'flw_secret_hash', 'smtp_password'];

    public static function load(Database $db): array
    {
        try {
            $rows = $db->all('SELECT setting_key, setting_value FROM settings');
        } catch (\Throwable) {
            return [];
        }

        $values = [];
        foreach ($rows as $row) {
            $key = strtoupper((string) ($row['setting_key'] ?? ''));
            $value = trim((string) ($row['setting_value'] ?? ''));
            if ($key !== '' && $value !== '') {
                $values[$key] = $value;
            }
        }

        return $values;
    }

    public static function apply(array $values): void
    {
        Config::setOverrides($values);
    }

    public static function snapshot(): array
    {
        return [
            'payment' => [
                'secret_key_set' => Config::get('FLW_SECRET_KEY', '') !== '',
                'secret_hash_set' => Config::get('FLW_SECRET_HASH', '') !== '',
                'currency' => strtoupper(Config::get('FLW_CURRENCY', 'NGN')),
                'redirect_url' => Config::get('FLW_REDIRECT_URL', ''),
            ],
            'smtp' => [
                'host' => Config::get('SMTP_HOST', ''),
                'port' => Config::get('SMTP_PORT', '587'),
                'username' => Config::get('SMTP_USERNAME', ''),
                'password_set' => Config::get('SMTP_PASSWORD', '') !== '',
                'encryption' => strtolower(Config::get('SMTP_ENCRYPTION', 'tls')),
                'auth' => strtolower(Config::get('SMTP_AUTH', 'auto')),
                'helo' => Config::get('SMTP_HELO', ''),
                'timeout' => Config::get('SMTP_TIMEOUT', '15'),
                'from_email' => Config::get('MAIL_FROM_EMAIL', ''),
                'from_name' => Config::get('MAIL_FROM_NAME', 'CREATIVEWEB TECHNOLOGIES LIMITED'),
                'notification_email' => Config::get('CONTACT_NOTIFICATION_EMAIL', ''),
            ],
        ];
    }

    public static function update(Database $db, array $data): void
    {
        foreach (self::FIELDS as $field => $key) {
            if (!array_key_exists($field, $data)) {
                continue;
            }

            $raw = $data[$field];
            if (!is_scalar($raw)) {
                continue;
            }

            $value = trim((string) $raw);
            if (in_array($field, self::SECRET_FIELDS, true) && $value === '') {
                continue;
            }

            if (strlen($value) > 4000) {
                continue;
            }

            if ($value === '') {
                $db->execute('DELETE FROM settings WHERE setting_key = ?', [$key]);
                continue;
            }

            if ($key === 'FLW_CURRENCY') {
                $value = strtoupper($value);
            }
            if ($key === 'SMTP_ENCRYPTION' || $key === 'SMTP_AUTH') {
                $value = strtolower($value);
            }

            $db->execute(
                'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()',
                [$key, $value]
            );
        }
    }
}
