<?php

declare(strict_types=1);

use Creativeweb\Backend\Api;
use Creativeweb\Backend\Auth;
use Creativeweb\Backend\Config;
use Creativeweb\Backend\Database;
use Creativeweb\Backend\EmailVerification;
use Creativeweb\Backend\Env;
use Creativeweb\Backend\Http;
use Creativeweb\Backend\Mailer;
use Creativeweb\Backend\PaymentService;

require __DIR__ . '/../vendor/autoload.php';

Env::load(dirname(__DIR__) . '/.env');
Http::applyCors();

try {
    $database = new Database();
    $auth = new Auth($database);
    $mailer = new Mailer($database);
    $payments = new PaymentService();
    $verification = new EmailVerification($database, $mailer);
    (new Api($database, $auth, $mailer, $payments, $verification))->handle();
} catch (Throwable $exception) {
    error_log('CREATIVEWEB API ERROR: ' . $exception->getMessage());
    Http::json([
        'message' => Config::isProduction()
            ? 'An unexpected server error occurred.'
            : 'An unexpected server error occurred: ' . $exception->getMessage(),
    ], 500);
}
