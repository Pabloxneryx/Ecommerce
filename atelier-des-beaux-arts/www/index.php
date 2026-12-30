<?php
declare(strict_types=1);

require dirname(__DIR__) . '/app/socle.php';

set_exception_handler(function (Throwable $x): void {
    error_log((string) $x);
    while (ob_get_level()) ob_end_clean();
    http_response_code(500);
    echo '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Erreur</title><p>Le site rencontre un problème technique. Vous pouvez nous écrire à ' . e(config('email_association')) . '.</p>';
});

$local = in_array(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0], ['localhost', '127.0.0.1'], true);
if (config('forcer_https') && !est_https() && !$local) {
    rediriger(rtrim((string) config('url'), '/') . ($_SERVER['REQUEST_URI'] ?? '/'), 301);
}

header('Content-Type: text/html; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'self' https://*.helloasso.com https://*.helloasso-sandbox.com; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");

$chemin = '/' . trim(rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH)), '/');
$envoi = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';

if ($chemin === '/admin' || str_starts_with($chemin, '/admin/')) {
    require dirname(__DIR__) . '/app/admin.php';
    exit;
}

if ($chemin === '/helloasso/notification') {
    if (!$envoi) erreur_404();
    recevoir_notification();
}

if (preg_match('~^/paiement/([a-f0-9]{32})(/retour|/erreur)?$~', $chemin, $m)) {
    require dirname(__DIR__) . '/app/paiement.php';
    exit;
}

const A_VENIR = 'publie = 1 AND COALESCE(fin, debut) >= CURDATE()';

switch ($chemin) {
    case '/':
        page('accueil', [
            'description' => "Association d'artistes à Montpellier : expositions, ateliers, accompagnement des artistes. Découvrez nos actions et adhérez.",
            'evenements' => lire('SELECT * FROM ada_evenements WHERE ' . A_VENIR . ' ORDER BY debut LIMIT 3'),
            'artistes' => lire('SELECT * FROM ada_adhesions WHERE publie = 1 ORDER BY id DESC LIMIT 4'),
        ]);

    case '/association':
        page('association', ['titre' => "L'association", 'actif' => 'association', 'description' => "Atelier des Beaux-Arts, association loi 1901 à Montpellier : son projet, ses publics, son fonctionnement."]);

    case '/actions':
        page('actions', [
            'titre' => 'Nos actions', 'actif' => 'actions',
            'description' => 'Expositions, ateliers, accompagnement des artistes : les actions et le programme de l\'Atelier des Beaux-Arts à Montpellier.',
            'evenements' => lire('SELECT * FROM ada_evenements WHERE ' . A_VENIR . ' ORDER BY debut'),
            'passes' => lire('SELECT * FROM ada_evenements WHERE publie = 1 AND COALESCE(fin, debut) < CURDATE() ORDER BY debut DESC LIMIT 40'),
        ]);

    case '/artistes':
        page('artistes', [
            'titre' => 'Les artistes', 'actif' => 'artistes', 'description' => "Les artistes membres de l'Atelier des Beaux-Arts à Montpellier.",
            'artistes' => lire('SELECT * FROM ada_adhesions WHERE publie = 1 ORDER BY nom_artiste'),
        ]);

    case '/adherer':
        require dirname(__DIR__) . '/app/adhesion.php';
        exit;

    case '/adherer/merci':
        page('merci', ['titre' => 'Demande reçue', 'indexer' => false, 'reglement' => (string) ($_GET['reglement'] ?? '')]);

    case '/contact':
        require dirname(__DIR__) . '/app/contact.php';
        exit;

    case '/mentions-legales':
        page('mentions', ['titre' => 'Mentions légales']);

    case '/confidentialite':
        page('confidentialite', ['titre' => 'Vos données personnelles']);

    case '/robots.txt':
        header('Content-Type: text/plain');
        echo config('masquer_moteurs') ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nDisallow: /admin\nSitemap: " . config('url') . "/sitemap.xml\n";
        exit;

    case '/sitemap.xml':
        header('Content-Type: application/xml; charset=UTF-8');
        echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        $urls = ['/', '/association', '/actions', '/artistes', '/adherer', '/contact'];
        foreach (lire('SELECT slug FROM ada_adhesions WHERE publie = 1') as $a) $urls[] = '/artistes/' . $a['slug'];
        foreach ($urls as $u) echo '<url><loc>' . e(config('url') . $u) . '</loc></url>';
        echo '</urlset>';
        exit;
}

if (preg_match('~^/artistes/([a-z0-9-]+)(/image)?$~', $chemin, $m)) {
    $a = lire('SELECT * FROM ada_adhesions WHERE publie = 1 AND slug = ?', [$m[1]])[0] ?? null;
    if (!$a) erreur_404();
    if (isset($m[2])) servir_image($a['image'], true);
    page('artiste', ['titre' => $a['nom_artiste'], 'actif' => 'artistes', 'a' => $a,
        'description' => $a['nom_artiste'] . ', ' . $a['disciplines'] . ". Artiste membre de l'Atelier des Beaux-Arts, Montpellier."]);
}

erreur_404();
