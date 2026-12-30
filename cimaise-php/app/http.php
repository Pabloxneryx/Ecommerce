<?php
declare(strict_types=1);

function redirect(string $to, int $code = 303): never { header('Location: ' . $to, true, $code); header('Cache-Control: no-store'); exit; }
/** Travail à faire une fois la réponse partie : le visiteur n'attend pas l'envoi des e-mails. */
function later(callable $f): void {
    register_shutdown_function(function () use ($f) {
        if (function_exists('fastcgi_finish_request')) { while (ob_get_level()) ob_end_flush(); fastcgi_finish_request(); }
        try { $f(); } catch (Throwable $e) { error_log('Après la réponse : ' . $e->getMessage()); }
    });
}
function not_found(): never {
    http_response_code(404);
    message_page("Rien n'est accroché ici", "Cette page n'existe pas, ou son auteur ne l'a pas mise en ligne.");
}
function denied(): never {
    http_response_code(403);
    message_page('Accès réservé', "Votre rôle ne donne pas accès à cette page.");
}

// Adresse => [fichier, fonction]. Les parenthèses capturées deviennent les paramètres de la fonction.
const ROUTES = [
    '' => ['public', 'home'],
    'artistes' => ['public', 'artists'],
    'oeuvres' => ['public', 'artworks'],
    'expositions' => ['public', 'shows'],
    'expositions/([a-z0-9-]+)' => ['public', 'show'],
    'agenda' => ['public', 'agenda_page'],
    'certificat' => ['public', 'certificate_search'],
    'certificat/([A-Za-z0-9-]{1,20})' => ['public', 'certificate_page'],
    'certificat/([A-Z0-9-]{14})/image' => ['public', 'certificate_image'],
    'contact' => ['public', 'contact_page'],
    'annonces' => ['public', 'news_page'],
    'signaler' => ['public', 'report_page'],
    'suivre' => ['public', 'follow_page'],
    'desabonnement' => ['public', 'one_click_unsubscribe'],
    'legal/(mentions|conditions|confidentialite)' => ['public', 'legal'],
    'sitemap\.xml' => ['public', 'sitemap'],
    'robots\.txt' => ['public', 'robots'],
    '\.well-known/security\.txt' => ['public', 'security_txt'],

    'inscription' => ['account', 'sign_up'],
    'connexion' => ['account', 'sign_in'],
    'connexion/code' => ['account', 'sign_in_code'],
    'deconnexion' => ['account', 'sign_out'],
    'mot-de-passe-oublie' => ['account', 'forgot'],
    'reinitialiser' => ['account', 'reset_password'],
    'confirmer' => ['account', 'confirm_identity'],

    'espace' => ['espace', 'space_works'],
    'espace/oeuvres/(nouvelle|\d+)' => ['espace', 'space_work'],
    'espace/site' => ['espace', 'space_site'],
    'espace/actualites' => ['espace', 'space_posts'],
    'espace/actualites/(nouvelle|\d+)' => ['espace', 'space_post'],
    'espace/agenda' => ['espace', 'space_agenda'],
    'espace/parcours' => ['espace', 'space_cv'],
    'espace/messages' => ['espace', 'space_messages'],
    'espace/statistiques' => ['espace', 'space_stats'],
    'espace/imprimer' => ['espace', 'space_print'],
    'espace/portfolio' => ['espace', 'space_portfolio'],
    'espace/certificats' => ['espace', 'space_certificates'],
    'espace/certificats/(\d+)' => ['espace', 'space_certificate_pdf'],
    'espace/guide' => ['espace', 'space_guide'],
    'espace/compte' => ['espace', 'space_account'],
    'espace/export' => ['espace', 'space_export'],
    'espace/securite' => ['espace', 'space_security'],
    'images' => ['images', 'upload_image'],
    'admin/images' => ['images', 'upload_site_image'],
    'admin/pages' => ['admin_pages', 'admin_pages'],
    'admin/pages/([a-z0-9-]{1,40})' => ['admin_pages', 'admin_page'],

    'admin' => ['admin', 'admin_home'],
    'admin/adherents' => ['admin_members', 'admin_members'],
    'admin/adherents/export' => ['admin_members', 'admin_members_export'],
    'admin/adherents/(\d+)' => ['admin_members', 'admin_member'],
    'admin/sites' => ['admin', 'admin_sites'],
    'admin/sites/(\d+)' => ['admin', 'admin_site'],
    'admin/contenus' => ['admin_content', 'admin_content'],
    'admin/signalements' => ['admin_content', 'admin_reports'],
    'admin/agenda' => ['admin_content', 'admin_agenda'],
    'admin/expositions' => ['admin_content', 'admin_shows'],
    'admin/expositions/(nouvelle|\d+)' => ['admin_content', 'admin_show'],
    'admin/certificats' => ['admin_content', 'admin_certificates'],
    'admin/adresses' => ['admin_system', 'admin_addresses'],
    'admin/emails' => ['admin_system', 'admin_mails'],
    'admin/emails/textes' => ['admin_messages', 'admin_templates'],
    'admin/messages' => ['admin_messages', 'admin_inbox'],
    'admin/ecrire' => ['admin_messages', 'admin_broadcast'],
    'admin/equipe' => ['admin_system', 'admin_team'],
    'admin/reglages' => ['admin_system', 'admin_settings'],
    'admin/journal' => ['admin_system', 'admin_audit'],
    'admin/sauvegardes' => ['admin_system', 'admin_backups'],
    'admin/sauvegardes/([0-9a-z-]+\.sql\.gz)' => ['admin_system', 'admin_backup_file'],
    'admin/sauvegardes/images/(\d{1,4})' => ['admin_system', 'admin_backup_images'],
    'admin/systeme' => ['admin_system', 'admin_system'],
];

function handle(): never {
    set_exception_handler('crash');
    ob_start();
    security_headers();
    $path = trim(rawurldecode((string) parse_url('http://x' . ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH)), '/');
    if (!mb_check_encoding($path, 'UTF-8') || str_contains($path, "\0")) { http_response_code(400); exit('Adresse invalide.'); }
    if (!in_array(method(), ['GET', 'HEAD', 'POST'], true)) { http_response_code(405); header('Allow: GET, HEAD, POST'); exit; }

    if (!installed()) { require __DIR__ . '/pages/install.php'; install(); }

    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $main = parse_url(config('url'));
    $platform = $main['host'] . (isset($main['port']) ? ':' . $main['port'] : '');
    $port = isset($main['port']) ? ':' . $main['port'] : '';
    $slug = null;
    if ($host !== $platform) {
        // Seuls les sous-domaines d'artistes connus sont acceptés ; tout autre nom est refusé.
        $base = config('base') . $port;
        if (!config('base') || !str_ends_with($host, ".$base")) { http_response_code(421); exit('Ce nom de domaine n\'est pas servi ici.'); }
        $slug = substr($host, 0, -strlen(".$base"));
        if ($path === '.well-known/cimaise') { header('Content-Type: text/plain'); exit(probe($slug)); }
    }
    if ($main['scheme'] === 'https' && !is_https()) redirect('https://' . $host . ($_SERVER['REQUEST_URI'] ?? '/'), 301);

    if (method() === 'POST' && !in_array($path, ['desabonnement', 'annonces'], true)) {
        if (!same_origin()) { http_response_code(403); message_page('Envoi refusé', 'Ce formulaire ne vient pas de notre site, ou votre navigateur bloque une information nécessaire. Rechargez la page et recommencez.'); }
        $s = session();
        $json = in_array($path, ['images', 'admin/images'], true) ? ($_SERVER['HTTP_X_CSRF'] ?? '') : ($_POST['_c'] ?? '');
        if ($s && $path !== 'vues' && !hash_equals($s['csrf'], is_string($json) ? $json : '')) {
            http_response_code(403);
            message_page('Page expirée', "Vous vous êtes reconnecté depuis l'ouverture de cette page. Revenez en arrière, rechargez-la et recommencez.");
        }
    }
    if (preg_match('~^i/([0-9a-f]{32})/([lm])$~D', $path, $m)) photo($m[1], $m[2]);
    if ($path === 'vues') count_view();
    if (setting('maintenance') === '1' && !is_team(user()) && !preg_match('~^(connexion|confirmer|deconnexion)~', $path)) {
        http_response_code(503);
        header('Retry-After: 1800');
        message_page('Travaux en cours', setting('maintenance_texte'), false);
    }

    if ($slug !== null) {
        $s = row('SELECT slug, subdomain FROM sites WHERE slug = ?', [$slug]) ?? row('SELECT s.slug, s.subdomain FROM old_slugs o JOIN sites s ON s.user_id = o.user_id WHERE o.slug = ?', [$slug]);
        if (!$s) redirect(url('/'), 302);
        if ($s['slug'] !== $slug || !$s['subdomain']) redirect(site_url($s) . ($path ? "/$path" : ''), 302);
        artist_site($slug, $path, '');
    }

    foreach (ROUTES as $re => [$file, $f]) {
        if (!preg_match("~^$re\$~D", $path, $m)) continue;
        if (is_file(__DIR__ . "/pages/$file.php")) require_once __DIR__ . "/pages/$file.php";
        if (str_starts_with($path, 'espace') || str_starts_with($path, 'admin') || session()) header('Cache-Control: private, no-store');
        $f(...array_slice($m, 1));
        exit;
    }
    [$first, $rest] = explode('/', $path, 2) + [1 => ''];
    if ($rest === '' && !isset(BUILT_IN[$first]) && preg_match('~^[a-z0-9-]{3,40}$~D', $first) && $p = content($first)) { require_once __DIR__ . '/pages/public.php'; if (session()) header('Cache-Control: private, no-store'); free_page($p); }
    if (preg_match('~^[a-z0-9-]{3,40}$~D', $first)) artist_site($first, $rest, '/' . $first);
    not_found();
}
function artist_site(string $slug, string $path, string $root): never {
    require_once __DIR__ . '/pages/artist.php';
    artist($slug, $path, $root);
    exit;
}
/** Réponse au test « ce sous-domaine arrive-t-il bien ici ? » de l'administration. */
function probe(string $slug): string { return 'cimaise ' . substr(hash_hmac('sha256', "sonde $slug", config('cle')), 0, 32); }

/** Compte une page vue, sans cookie. Une même personne compte une fois par page et par demi-heure. */
function count_view(): never {
    http_response_code(204);
    $slug = posted_text('site'); $work = (int) ($_POST['oeuvre'] ?? 0);
    if (method() !== 'POST' || strlen($slug) > 40 || $work < 0 || preg_match('~bot|crawl|spider|preview|headless~i', agent() ?: 'bot')) exit;
    $s = row('SELECT s.user_id FROM sites s WHERE s.slug = ? AND ' . sql_public(), [$slug]);
    if (!$s || (int) (user()['id'] ?? 0) === (int) $s['user_id']) exit;
    if ($work && !work((int) $s['user_id'], $work)) exit;
    $who = client_key();
    if (!allow("vues:$who", 200, 60) || !allow("vue:$who:$slug:$work", 1, 30)) exit;
    run('INSERT INTO views (user_id, day, artwork_id) VALUES (?, CURDATE(), ?) ON DUPLICATE KEY UPDATE hits = hits + 1', [$s['user_id'], $work]);
    exit;
}

/** Panne : le détail va dans le journal du serveur, le visiteur ne voit qu'un numéro. */
function crash(Throwable $e): void {
    $id = strtoupper(bin2hex(random_bytes(4)));
    error_log("[$id] " . get_class($e) . ' : ' . $e->getMessage() . ' dans ' . $e->getFile() . ':' . $e->getLine() . "\n" . $e->getTraceAsString());
    while (ob_get_level()) ob_end_clean();
    if (!headers_sent()) { http_response_code(500); header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store'); }
    echo '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Panne</title><link rel="stylesheet" href="/css/plateforme.css"><main class="wrap center"><h1>La page n\'a pas pu s\'afficher</h1><p>Le problème vient de notre côté. Rechargez la page dans un instant.</p><p class="fine">Référence : ' . $id . '</p></main></html>';
}
