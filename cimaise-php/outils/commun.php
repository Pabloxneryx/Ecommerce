<?php
declare(strict_types=1);
// Outils en ligne de commande : jamais depuis le web.
if (isset($_SERVER['REQUEST_METHOD'])) { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/bootstrap.php';
ini_set('display_errors', '1');
if (!installed()) exit("Le site n'est pas installé.\n");
