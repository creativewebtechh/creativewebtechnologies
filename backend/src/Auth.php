<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Auth
{
    private Database $db;
    private ?array $session = null;

    public function __construct(Database $db)
    {
        $this->db = $db;
    }

    private function cookieName(): string
    {
        return Config::get('SESSION_COOKIE', 'cwt_session');
    }

    private function setCookie(string $token): void
    {
        setcookie($this->cookieName(), $token, [
            'expires' => time() + (int) Config::get('SESSION_LIFETIME', '1209600'),
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => Config::isProduction(),
        ]);
    }

    private function createSession(string $userType = '', int $userId = 0): array
    {
        $token = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $token);
        $csrf = bin2hex(random_bytes(32));
        $expires = date('Y-m-d H:i:s', time() + (int) Config::get('SESSION_LIFETIME', '1209600'));

        $this->db->execute(
            'INSERT INTO sessions (token_hash, csrf_token, user_type, user_id, expires_at) VALUES (?, ?, ?, ?, ?)',
            [$tokenHash, $csrf, $userType !== '' ? $userType : null, $userId > 0 ? $userId : null, $expires]
        );

        $this->setCookie($token);

        return [
            'token' => $token,
            'token_hash' => $tokenHash,
            'csrf_token' => $csrf,
            'user_type' => $userType,
            'user_id' => $userId,
        ];
    }

    public function current(): ?array
    {
        if ($this->session !== null) {
            return $this->session;
        }

        $token = $_COOKIE[$this->cookieName()] ?? '';
        if (!is_string($token) || $token === '') {
            return null;
        }

        $row = $this->db->one(
            'SELECT token_hash, csrf_token, user_type, user_id, expires_at FROM sessions WHERE token_hash = ? LIMIT 1',
            [hash('sha256', $token)]
        );

        if ($row === null || strtotime((string) $row['expires_at']) < time()) {
            return null;
        }

        $this->session = [
            'token' => $token,
            'token_hash' => (string) $row['token_hash'],
            'csrf_token' => (string) $row['csrf_token'],
            'user_type' => (string) ($row['user_type'] ?? ''),
            'user_id' => (int) ($row['user_id'] ?? 0),
        ];

        return $this->session;
    }

    public function ensureSession(): array
    {
        return $this->current() ?? $this->createSession();
    }

    public function login(string $userType, int $userId): array
    {
        $session = $this->current();
        if ($session === null) {
            return $this->createSession($userType, $userId);
        }

        $this->db->execute(
            'UPDATE sessions SET user_type = ?, user_id = ? WHERE token_hash = ?',
            [$userType, $userId, $session['token_hash']]
        );

        $this->session['user_type'] = $userType;
        $this->session['user_id'] = $userId;
        return $this->session;
    }

    public function logout(): void
    {
        $session = $this->current();
        if ($session !== null) {
            $this->db->execute('DELETE FROM sessions WHERE token_hash = ?', [$session['token_hash']]);
        }
        setcookie($this->cookieName(), '', [
            'expires' => time() - 3600,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => Config::isProduction(),
        ]);
        $this->session = null;
    }

    public function verifyCsrf(): void
    {
        $session = $this->ensureSession();
        $header = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($header) || !hash_equals($session['csrf_token'], $header)) {
            Http::fail('Invalid or missing CSRF token.', 403);
        }
    }

    public function requireUser(string $type): array
    {
        $session = $this->current();
        if ($session === null || $session['user_type'] !== $type || $session['user_id'] <= 0) {
            Http::fail('Authentication required.', 401);
        }

        $table = $type === 'admin' ? 'admins' : 'students';
        $columns = $type === 'admin' ? 'id, name, email' : 'id, name, email, email_verified_at';
        $user = $this->db->one("SELECT {$columns} FROM {$table} WHERE id = ? LIMIT 1", [$session['user_id']]);
        if ($user === null) {
            Http::fail('Authentication required.', 401);
        }

        $user['email_verified'] = $type === 'admin' || ($user['email_verified_at'] ?? null) !== null;
        unset($user['email_verified_at']);
        return $user;
    }

    public function requireAdmin(): array
    {
        return $this->requireUser('admin');
    }

    public function userSummary(?array $session): ?array
    {
        if ($session === null || $session['user_type'] === '' || $session['user_id'] <= 0) {
            return null;
        }

        $table = $session['user_type'] === 'admin' ? 'admins' : 'students';
        $columns = $session['user_type'] === 'admin' ? 'id, name, email' : 'id, name, email, email_verified_at';
        $user = $this->db->one("SELECT {$columns} FROM {$table} WHERE id = ? LIMIT 1", [$session['user_id']]);
        if ($user === null) {
            return null;
        }

        return [
            'id' => (int) $user['id'],
            'name' => (string) $user['name'],
            'email' => (string) $user['email'],
            'role' => $session['user_type'],
            'email_verified' => $session['user_type'] === 'admin' || ($user['email_verified_at'] ?? null) !== null,
        ];
    }
}
