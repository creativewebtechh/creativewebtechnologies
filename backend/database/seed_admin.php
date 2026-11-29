<?php

declare(strict_types=1);

use Creativeweb\Backend\Database;
use Creativeweb\Backend\Env;

require __DIR__ . '/../vendor/autoload.php';

Env::load(dirname(__DIR__) . '/.env');

$name = Env::get('ADMIN_NAME', 'Creativeweb Administrator');
$email = Env::get('ADMIN_EMAIL', 'admin@example.com');
$password = Env::get('ADMIN_PASSWORD', '');

if ($password === '') {
    fwrite(STDERR, "ADMIN_PASSWORD must be set in backend/.env or Railway variables\n");
    exit(1);
}

$db = new Database();
$existing = $db->one('SELECT id FROM admins WHERE email = ? LIMIT 1', [$email]);
$hash = password_hash($password, PASSWORD_DEFAULT);

if ($existing === null) {
    $db->execute('INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [$name, $email, $hash, 'admin']);
    fwrite(STDOUT, "Administrator created for {$email}\n");
} else {
    $db->execute('UPDATE admins SET name = ?, password_hash = ? WHERE id = ?', [$name, $hash, $existing['id']]);
    fwrite(STDOUT, "Administrator credentials updated for {$email}\n");
}
