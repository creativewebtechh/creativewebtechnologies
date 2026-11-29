<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Mailer
{
    private Database $db;

    public function __construct(Database $db)
    {
        $this->db = $db;
    }

    public function notify(string $subject, string $body, string $replyTo): bool
    {
        return $this->send(
            Config::get('CONTACT_NOTIFICATION_EMAIL', Config::get('MAIL_FROM_EMAIL', '')),
            Config::get('MAIL_FROM_NAME', 'CREATIVEWEB TECHNOLOGIES LIMITED'),
            $subject,
            $body,
            '',
            $replyTo
        );
    }

    public function send(string $to, string $toName, string $subject, string $textBody, string $htmlBody = '', string $replyTo = ''): bool
    {
        $to = trim($to);
        if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
            $this->log($to, $subject, $textBody, 'failed');
            return false;
        }

        $from = Config::get('MAIL_FROM_EMAIL', '');
        if ($from === '') {
            $from = Config::get('SMTP_USERNAME', '');
        }
        if (!filter_var($from, FILTER_VALIDATE_EMAIL)) {
            $this->log($to, $subject, $textBody, 'failed');
            return false;
        }

        $fromName = Config::get('MAIL_FROM_NAME', 'CREATIVEWEB TECHNOLOGIES LIMITED');
        $replyTo = filter_var(trim($replyTo), FILTER_VALIDATE_EMAIL) ? trim($replyTo) : '';
        $message = $this->buildMessage($to, $toName, $from, $fromName, $subject, $textBody, $htmlBody, $replyTo);

        if (Config::get('SMTP_HOST', '') === '') {
            $this->log($to, $subject, $textBody, 'stored_only');
            return false;
        }

        try {
            $sent = $this->sendWithSmtp($from, $to, $message['headers'], $message['body']);
        } catch (\Throwable) {
            $sent = false;
        }

        $this->log($to, $subject, $textBody, $sent ? 'sent' : 'failed');
        return $sent;
    }

    private function buildMessage(string $to, string $toName, string $from, string $fromName, string $subject, string $textBody, string $htmlBody, string $replyTo): array
    {
        $headers = [
            'From: ' . $this->encodeHeader($fromName) . ' <' . $from . '>',
            'To: ' . $this->encodeHeader($toName) . ' <' . $to . '>',
            'Subject: ' . $this->encodeHeader($subject),
            'MIME-Version: 1.0',
        ];

        if ($replyTo !== '') {
            $headers[] = 'Reply-To: ' . $replyTo;
        }

        $text = $this->normalizeLines($textBody);
        if ($htmlBody === '') {
            $headers[] = 'Content-Type: text/plain; charset=UTF-8';
            $headers[] = 'Content-Transfer-Encoding: 8bit';
            return ['headers' => implode("\r\n", $headers), 'body' => $text];
        }

        $boundary = '----CWT_' . bin2hex(random_bytes(8));
        $headers[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';

        $body = '--' . $boundary . "\r\n";
        $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
        $body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
        $body .= $text . "\r\n";
        $body .= '--' . $boundary . "\r\n";
        $body .= "Content-Type: text/html; charset=UTF-8\r\n";
        $body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
        $body .= $this->normalizeLines($htmlBody) . "\r\n";
        $body .= '--' . $boundary . '--';

        return ['headers' => implode("\r\n", $headers), 'body' => $body];
    }

    private function sendWithSmtp(string $from, string $to, string $headers, string $body): bool
    {
        $host = Config::get('SMTP_HOST', '');
        $port = (int) Config::get('SMTP_PORT', '587');
        $encryption = strtolower(Config::get('SMTP_ENCRYPTION', 'tls'));
        $timeout = (int) Config::get('SMTP_TIMEOUT', '15');
        $remote = ($encryption === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;

        $socket = stream_socket_client($remote, $errorNumber, $errorMessage, $timeout, STREAM_CLIENT_CONNECT);
        if ($socket === false) {
            return false;
        }
        stream_set_timeout($socket, $timeout);

        try {
            if ($this->readResponse($socket)['code'] !== 220) {
                return false;
            }

            $heloHost = Config::get('SMTP_HELO', '') ?: (gethostname() ?: 'localhost');
            $helo = $this->command($socket, 'EHLO ' . $heloHost, 250);
            if (!$helo['ok']) {
                $helo = $this->command($socket, 'HELO ' . $heloHost, 250);
                if (!$helo['ok']) {
                    return false;
                }
            }

            if ($encryption === 'tls') {
                if (!$this->command($socket, 'STARTTLS', 220)['ok']) {
                    return false;
                }
                if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    return false;
                }
                $helo = $this->command($socket, 'EHLO ' . $heloHost, 250);
                if (!$helo['ok']) {
                    return false;
                }
            }

            $username = Config::get('SMTP_USERNAME', '');
            $password = Config::get('SMTP_PASSWORD', '');
            if ($username !== '' || $password !== '') {
                if (!$this->authenticate($socket, $helo['lines'], $username, $password)) {
                    return false;
                }
            }

            if (!$this->command($socket, 'MAIL FROM:<' . $from . '>', 250)['ok']) {
                return false;
            }
            if (!$this->command($socket, 'RCPT TO:<' . $to . '>', 250)['ok'] && !$this->command($socket, 'RCPT TO:<' . $to . '>', 251)['ok']) {
                return false;
            }
            if (!$this->command($socket, 'DATA', 354)['ok']) {
                return false;
            }

            fwrite($socket, $this->dotStuff($headers . "\r\n\r\n" . $body) . "\r\n.\r\n");
            $dataResponse = $this->readResponse($socket);
            if ($dataResponse['code'] !== 250) {
                return false;
            }

            $this->command($socket, 'QUIT', 221);
            return true;
        } finally {
            fclose($socket);
        }
    }

    private function authenticate($socket, array $heloLines, string $username, string $password): bool
    {
        $advertised = implode(' ', $heloLines);
        $mode = strtolower(Config::get('SMTP_AUTH', 'auto'));

        if ($mode === 'none') {
            return true;
        }

        if ($mode === 'login' || ($mode === 'auto' && stripos($advertised, 'LOGIN') !== false)) {
            if (!$this->command($socket, 'AUTH LOGIN', 334)['ok']) {
                return false;
            }
            if (!$this->command($socket, base64_encode($username), 334)['ok']) {
                return false;
            }
            return $this->command($socket, base64_encode($password), 235)['ok'];
        }

        if ($mode === 'plain' || ($mode === 'auto' && stripos($advertised, 'PLAIN') !== false)) {
            $credentials = base64_encode("\0" . $username . "\0" . $password);
            return $this->command($socket, 'AUTH PLAIN ' . $credentials, 235)['ok'];
        }

        return false;
    }

    private function command($socket, string $command, int $expected): array
    {
        fwrite($socket, $command . "\r\n");
        $response = $this->readResponse($socket);
        $response['ok'] = $response['code'] === $expected;
        return $response;
    }

    private function readResponse($socket): array
    {
        $code = 0;
        $lines = [];

        while (($line = fgets($socket, 2048)) !== false) {
            $line = rtrim($line, "\r\n");
            $lines[] = $line;

            if (preg_match('/^(\d{3})([ -])/', $line, $matches) === 1) {
                $code = (int) $matches[1];
                if ($matches[2] === ' ') {
                    break;
                }
            }
        }

        return ['code' => $code, 'lines' => $lines];
    }

    private function normalizeLines(string $value): string
    {
        return str_replace(["\r\n", "\r"], "\n", $value);
    }

    private function dotStuff(string $value): string
    {
        $value = str_replace(["\r\n", "\n", "\r"], "\r\n", $value);
        return preg_replace('/^\./m', '..', $value) ?? $value;
    }

    private function encodeHeader(string $value): string
    {
        $value = str_replace(["\r", "\n"], '', $value);
        if (function_exists('mb_encode_mimeheader')) {
            return mb_encode_mimeheader($value, 'UTF-8', 'B');
        }
        return '=?UTF-8?B?' . base64_encode($value) . '?=';
    }

    private function log(string $to, string $subject, string $body, string $status): void
    {
        $this->db->execute(
            'INSERT INTO email_logs (to_email, subject, body, status) VALUES (?, ?, ?, ?)',
            [$to, $subject, $body, $status]
        );
    }
}
