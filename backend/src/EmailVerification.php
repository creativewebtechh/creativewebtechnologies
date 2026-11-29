<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class EmailVerification
{
    private Database $db;
    private Mailer $mailer;

    public function __construct(Database $db, Mailer $mailer)
    {
        $this->db = $db;
        $this->mailer = $mailer;
    }

    public function issueAndSend(int $studentId, string $name, string $email): array
    {
        $this->db->execute(
            'DELETE FROM email_verification_tokens WHERE student_id = ? AND verified_at IS NULL',
            [$studentId]
        );

        $token = bin2hex(random_bytes(32));
        $expiresAt = date('Y-m-d H:i:s', time() + (int) Config::get('EMAIL_VERIFICATION_TTL', '86400'));

        $this->db->execute(
            'INSERT INTO email_verification_tokens (student_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [$studentId, hash('sha256', $token), $expiresAt]
        );

        $link = Config::frontendUrl() . '/verify-email?token=' . rawurlencode($token);
        $text = "Hello {$name},\r\n\r\n";
        $text .= "Verify your CREATIVEWEB TECHNOLOGIES LIMITED academy email address.\r\n\r\n";
        $text .= "Open this link: {$link}\r\n\r\n";
        $text .= 'This link expires in 24 hours. If you did not create this account, you can ignore this email.';

        $html = '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#222222">';
        $html .= '<h2 style="color:#35C9BD">Verify your academy email</h2>';
        $html .= '<p>Hello ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . ',</p>';
        $html .= '<p>Verify your CREATIVEWEB TECHNOLOGIES LIMITED academy email address.</p>';
        $html .= '<p><a href="' . htmlspecialchars($link, ENT_QUOTES, 'UTF-8') . '" style="background:#F36C32;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Verify email</a></p>';
        $html .= '<p>Or copy this link into your browser:<br>' . htmlspecialchars($link, ENT_QUOTES, 'UTF-8') . '</p>';
        $html .= '<p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>';
        $html .= '</div>';

        $sent = $this->mailer->send(
            $email,
            $name,
            'Verify your academy email',
            $text,
            $html,
            Config::get('MAIL_FROM_EMAIL', '')
        );

        return ['token' => $token, 'sent' => $sent, 'expires_at' => $expiresAt];
    }

    public function verify(string $token): array
    {
        if (preg_match('/^[a-f0-9]{64}$/', $token) !== 1) {
            Http::fail('This verification link is invalid.', 400);
        }

        $row = $this->db->one(
            'SELECT v.id, v.student_id, v.expires_at, s.email FROM email_verification_tokens v JOIN students s ON s.id = v.student_id WHERE v.token_hash = ? AND v.verified_at IS NULL LIMIT 1',
            [hash('sha256', $token)]
        );

        if ($row === null) {
            Http::fail('This verification link is invalid or has already been used.', 400);
        }

        if (strtotime((string) $row['expires_at']) < time()) {
            $this->db->execute('DELETE FROM email_verification_tokens WHERE id = ?', [$row['id']]);
            Http::fail('This verification link has expired. Request a new one.', 410);
        }

        $now = date('Y-m-d H:i:s');
        $studentId = (int) $row['student_id'];

        $this->db->execute('UPDATE email_verification_tokens SET verified_at = ? WHERE id = ?', [$now, $row['id']]);
        $this->db->execute('UPDATE students SET email_verified_at = ? WHERE id = ?', [$now, $studentId]);
        $this->db->execute('DELETE FROM email_verification_tokens WHERE student_id = ? AND verified_at IS NULL', [$studentId]);

        return ['student_id' => $studentId, 'email' => (string) $row['email']];
    }

    public function resend(int $studentId): array
    {
        $student = $this->db->one(
            'SELECT name, email, email_verified_at FROM students WHERE id = ? LIMIT 1',
            [$studentId]
        );

        if ($student === null) {
            Http::fail('Student account not found.', 404);
        }
        if ($student['email_verified_at'] !== null) {
            Http::fail('This email address is already verified.', 409);
        }

        return $this->issueAndSend(
            $studentId,
            (string) $student['name'],
            (string) $student['email']
        );
    }

    public function isVerified(int $studentId): bool
    {
        $value = $this->db->scalar('SELECT email_verified_at FROM students WHERE id = ? LIMIT 1', [$studentId]);
        return $value !== null && $value !== '';
    }
}
