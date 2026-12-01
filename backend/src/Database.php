<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

use PDO;
use PDOException;

final class Database
{
    private ?PDO $pdo = null;

    public function pdo(): PDO
    {
        if ($this->pdo === null) {
            $connection = $this->connectionDetails();

            $this->pdo = new PDO($connection['dsn'], $connection['user'], $connection['pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        }

        return $this->pdo;
    }

    private function connectionDetails(): array
    {
        $url = Config::get('MYSQL_URL', '');
        if ($url === '') {
            $url = Config::get('DATABASE_URL', '');
        }

        if ($url !== '') {
            $parts = parse_url($url);
            if ($parts === false) {
                throw new PDOException('Invalid MYSQL_URL/DATABASE_URL.');
            }

            $host = $parts['host'] ?? Config::get('MYSQLHOST', Config::get('DB_HOST', '127.0.0.1'));
            $port = (string) ($parts['port'] ?? Config::get('MYSQLPORT', Config::get('DB_PORT', '3306')));
            $name = ltrim((string) ($parts['path'] ?? ''), '/');
            if ($name === '') {
                $name = Config::get('MYSQLDATABASE', Config::get('DB_NAME', 'creativeweb_tech'));
            }
            $user = rawurldecode((string) ($parts['user'] ?? Config::get('MYSQLUSER', Config::get('DB_USER', 'root'))));
            $pass = rawurldecode((string) ($parts['pass'] ?? Config::get('MYSQLPASSWORD', Config::get('DB_PASS', ''))));
        } else {
            $host = Config::get('MYSQLHOST', Config::get('DB_HOST', '127.0.0.1'));
            $port = Config::get('MYSQLPORT', Config::get('DB_PORT', '3306'));
            $name = Config::get('MYSQLDATABASE', Config::get('DB_NAME', 'creativeweb_tech'));
            $user = Config::get('MYSQLUSER', Config::get('DB_USER', 'root'));
            $pass = Config::get('MYSQLPASSWORD', Config::get('DB_PASS', ''));
        }

        $charset = Config::get('DB_CHARSET', 'utf8mb4');

        return [
            'dsn' => sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $host, $port, $name, $charset),
            'user' => $user,
            'pass' => $pass,
            'host' => $host,
            'port' => $port,
            'name' => $name,
        ];
    }

    public function target(): array
    {
        try {
            $connection = $this->connectionDetails();
        } catch (PDOException) {
            return ['host' => '', 'port' => '', 'name' => ''];
        }

        return [
            'host' => $connection['host'],
            'port' => $connection['port'],
            'name' => $connection['name'],
        ];
    }

    public function all(string $sql, array $params = []): array
    {
        $statement = $this->pdo()->prepare($sql);
        $statement->execute($params);
        return $statement->fetchAll();
    }

    public function one(string $sql, array $params = []): ?array
    {
        $statement = $this->pdo()->prepare($sql);
        $statement->execute($params);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function execute(string $sql, array $params = []): void
    {
        $statement = $this->pdo()->prepare($sql);
        $statement->execute($params);
    }

    public function insert(string $sql, array $params = []): int
    {
        $this->execute($sql, $params);
        return (int) $this->pdo()->lastInsertId();
    }

    public function scalar(string $sql, array $params = []): mixed
    {
        $statement = $this->pdo()->prepare($sql);
        $statement->execute($params);
        return $statement->fetchColumn();
    }

    public function isAvailable(): bool
    {
        try {
            $this->pdo()->query('SELECT 1');
            return true;
        } catch (PDOException) {
            return false;
        }
    }
}
