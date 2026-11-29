<?php

declare(strict_types=1);

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$dist = __DIR__ . '/dist';

if ($uri === '/api' || str_starts_with($uri, '/api/')) {
    require __DIR__ . '/backend/public/index.php';
    return true;
}

if ($uri === '/') {
    return false;
}

$requested = realpath($dist . $uri);
if ($requested !== false && str_starts_with($requested, $dist . DIRECTORY_SEPARATOR) && is_file($requested)) {
    return false;
}

header('Content-Type: text/html; charset=utf-8');
require $dist . '/index.html';
return true;
