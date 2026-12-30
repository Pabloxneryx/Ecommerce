<?php
declare(strict_types=1);

// Point de départ commun au site, à la tâche planifiée et aux outils en ligne de commande.
define('ROOT', dirname(__DIR__));
const VERSION = '1.2.0';
if (PHP_VERSION_ID < 80200) { http_response_code(503); exit('Ce site demande PHP 8.2 ou plus récent.'); }

// Les erreurs vont dans un fichier hors du dossier public, jamais à l'écran.
error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
if (is_dir(ROOT . '/data/journaux') || @mkdir(ROOT . '/data/journaux', 0700, true)) ini_set('error_log', ROOT . '/data/journaux/php-' . date('Y-m') . '.log');
date_default_timezone_set('Europe/Paris');
mb_internal_encoding('UTF-8');
ini_set('zend.exception_ignore_args', '1'); // Aucun mot de passe dans les traces d'erreur.

require ROOT . '/vendor/autoload.php';
foreach (['config', 'db', 'options', 'i18n', 'security', 'auth', 'form', 'mail', 'images', 'data', 'pdf', 'view', 'cms', 'files', 'maintenance', 'http'] as $f) require __DIR__ . "/$f.php";
