<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

force_https();
security_headers("default-src 'none'; frame-ancestors 'none'");
if (!current_user()) {
    http_response_code(401);
    exit;
}
$id = (string) ($_GET['id'] ?? '');
$f = preg_match('/^[a-f0-9]{32}$/', $id) ? data_path('photos/' . $id . '.jpg') : '';
if ($f === '' || !is_file($f)) {
    http_response_code(404);
    exit;
}
header('Content-Type: image/jpeg');
header('Content-Length: ' . filesize($f));
header('Cache-Control: private, max-age=86400');
readfile($f);
