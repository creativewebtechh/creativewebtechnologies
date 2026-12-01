<?php

declare(strict_types=1);

use Creativeweb\Backend\Database;
use Creativeweb\Backend\Env;

require __DIR__ . '/../vendor/autoload.php';

Env::load(dirname(__DIR__) . '/.env');

$schema = file_get_contents(__DIR__ . '/schema.sql');
if ($schema === false) {
    fwrite(STDERR, "Unable to read schema.sql\n");
    exit(1);
}

$schema = preg_replace('/^CREATE DATABASE IF NOT EXISTS[^;]*;/im', ' ', $schema) ?? $schema;
$schema = preg_replace('/^USE\s+[^;]*;/im', ' ', $schema) ?? $schema;

$database = new Database();
$count = 0;

$attempts = 15;
for ($attempt = 1; $attempt <= $attempts; $attempt++) {
    try {
        $database->pdo();
        break;
    } catch (PDOException $exception) {
        if ($attempt === $attempts) {
            $target = $database->target();
            fwrite(STDERR, sprintf(
                "Database connection failed after %d attempts: host=%s port=%s database=%s (%s)\n",
                $attempts,
                $target['host'],
                $target['port'],
                $target['name'],
                $exception->getMessage()
            ));
            exit(1);
        }

        sleep(2);
    }
}

foreach (preg_split('/;\s*/', $schema) ?: [] as $statement) {
    $statement = trim($statement);
    if ($statement === '') {
        continue;
    }

    $database->execute($statement);
    $count++;
}

$hasVerifiedColumn = (int) $database->scalar(
    "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'email_verified_at'"
);

if ($hasVerifiedColumn === 0) {
    $database->execute('ALTER TABLE students ADD COLUMN email_verified_at DATETIME NULL AFTER password_hash');
    $count++;
}

fwrite(STDOUT, "Migration complete: {$count} statements\n");
