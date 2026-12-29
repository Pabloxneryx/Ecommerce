<?php
declare(strict_types=1);
// À déclarer chez OVH : Hébergement > Plus > Tâches planifiées - Cron. Commande : ce fichier. Fréquence : toutes les heures.
if (isset($_SERVER['REQUEST_METHOD'])) { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/bootstrap.php';
if (!installed()) exit("Le site n'est pas installé.\n");
echo date('Y-m-d H:i'), ' ', implode(' ; ', cron()), "\n";
