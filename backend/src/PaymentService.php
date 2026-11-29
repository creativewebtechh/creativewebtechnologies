<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

use RuntimeException;

final class PaymentService
{
    private function secretKey(): string
    {
        return Config::get('FLW_SECRET_KEY', '');
    }

    private function currency(): string
    {
        return strtoupper(Config::get('FLW_CURRENCY', 'NGN'));
    }

    public function configured(): bool
    {
        return $this->secretKey() !== '' && function_exists('curl_init');
    }

    private function request(string $method, string $url, ?array $payload = null): array
    {
        if (!$this->configured()) {
            throw new RuntimeException('Flutterwave is not configured.');
        }

        $handle = curl_init($url);
        if ($handle === false) {
            throw new RuntimeException('Unable to start payment request.');
        }

        $headers = [
            'Authorization: Bearer ' . $this->secretKey(),
            'Content-Type: application/json',
            'Accept: application/json',
        ];

        curl_setopt_array($handle, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 30,
        ]);

        if ($payload !== null) {
            curl_setopt($handle, CURLOPT_POSTFIELDS, json_encode($payload, JSON_THROW_ON_ERROR));
        }

        $response = curl_exec($handle);
        $error = curl_error($handle);
        $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        curl_close($handle);

        if ($response === false || $error !== '') {
            throw new RuntimeException('Payment provider request failed.');
        }

        $decoded = json_decode((string) $response, true);
        if (!is_array($decoded)) {
            throw new RuntimeException('Payment provider returned an invalid response.');
        }

        if ($status < 200 || $status >= 300) {
            throw new RuntimeException('Payment provider rejected the request.');
        }

        return $decoded;
    }

    public function initialize(string $txRef, float $amount, string $email, string $name, string $phone, int $enrollmentId): string
    {
        $response = $this->request('POST', 'https://api.flutterwave.com/v3/payments', [
            'tx_ref' => $txRef,
            'amount' => $amount,
            'currency' => $this->currency(),
            'redirect_url' => Config::get('FLW_REDIRECT_URL', Config::frontendUrl() . '/student/enrollments'),
            'customer' => [
                'email' => $email,
                'name' => $name,
                'phone_number' => $phone,
            ],
            'customizations' => [
                'title' => 'CREATIVEWEB TECHNOLOGIES LIMITED Academy',
            ],
            'meta' => [
                'enrollment_id' => $enrollmentId,
                'company' => 'CREATIVEWEB TECHNOLOGIES LIMITED',
            ],
        ]);

        $link = $response['data']['link'] ?? null;
        if (!is_string($link) || $link === '') {
            throw new RuntimeException('Payment provider did not return a checkout link.');
        }

        return $link;
    }

    public function verify(string|int $transactionId): array
    {
        $id = rawurlencode((string) $transactionId);
        $response = $this->request('GET', 'https://api.flutterwave.com/v3/transactions/' . $id . '/verify');
        $data = $response['data'] ?? null;
        return is_array($data) ? $data : [];
    }

    public function currencyCode(): string
    {
        return $this->currency();
    }
}
