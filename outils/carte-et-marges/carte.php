<?php
/* Seule page publique : la carte, si vous avez choisi de la publier. Aucun script n'y est autorisé. */
declare(strict_types=1);
require __DIR__ . '/lib.php';

force_https();
security_headers("default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; script-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
header('Cache-Control: public, max-age=300');
$f = data_path('public/carte.html');
if (!is_file($f)) {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carte</title><p style="font:16px system-ui;margin:40px;text-align:center">La carte n\'est pas encore en ligne.</p></html>';
    exit;
}
header('Content-Type: text/html; charset=utf-8');
readfile($f);
