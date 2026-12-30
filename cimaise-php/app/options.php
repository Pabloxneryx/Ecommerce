<?php
declare(strict_types=1);

const DISCIPLINES = ['Peinture', 'Dessin', 'Gravure et estampe', 'Photographie', 'Sculpture', 'Céramique', 'Collage', 'Art textile', 'Illustration', 'Art numérique', 'Installation', 'Autre'];
const STATUSES = ['disponible' => 'Disponible', 'reservee' => 'Réservée', 'vendue' => 'Vendue', 'hors-vente' => 'Hors vente'];

// Apparence des sites : cinq réglages, et des thèmes qui les combinent. Ajouter un thème = ajouter une ligne à THEMES.
const LAYOUTS = [
    'accrochage' => ['Accrochage', "En ligne, à hauteur d'œil"],
    'mosaique' => ['Mosaïque', 'Colonnes de hauteurs libres'],
    'cartel' => ['Une par une', 'Grand format, cartel à côté'],
    'affiche' => ['Affiche', 'La première œuvre en très grand'],
    'grille' => ['Grille', 'Des cases égales, bien rangées'],
    'planche' => ['Planche-contact', "Beaucoup d'images à la fois"],
    'index' => ['Liste', 'Un inventaire, ligne par ligne'],
];
const PALETTES = [
    'blanc' => ['Blanc', '#ffffff', '#191616'], 'perle' => ['Gris perle', '#e4e5e3', '#1a1d1c'], 'ivoire' => ['Ivoire', '#f5efdc', '#2a2113'],
    'platre' => ['Plâtre rose', '#f2c9c0', '#2c0f16'], 'lilas' => ['Lilas', '#cdbff0', '#1d1138'], 'ciel' => ['Ciel', '#b9daec', '#0c2433'],
    'tilleul' => ['Tilleul', '#d9e0b4', '#1d2610'], 'ocre' => ['Ocre', '#e6b045', '#241803'], 'brique' => ['Brique', '#95301e', '#fff4ec'],
    'bordeaux' => ['Bordeaux', '#4b1022', '#fbe9e4'], 'sapin' => ['Sapin', '#143d34', '#eef5e8'], 'outremer' => ['Outremer', '#1f2c8f', '#f1f2ff'],
    'nuit' => ['Nuit', '#10142e', '#eceefb'], 'graphite' => ['Graphite', '#212225', '#f0efec'], 'noir' => ['Noir', '#000000', '#f4f4f4'],
];
const FONTS = ['grotesque' => ['Sobre'], 'garamond' => ['Classique'], 'bodoni' => ['Élégante'], 'syne' => ['Affirmée'], 'anton' => ['Affiche'], 'mono' => ['Machine'], 'caveat' => ['Manuscrite']];
const CADRES = ['aucun' => ['Aucun'], 'ombre' => ['Ombre'], 'passe' => ['Passe-partout'], 'noir' => ['Baguette noire'], 'dore' => ['Baguette dorée']];
const ENTETES = ['ligne' => ['Sur une ligne'], 'centre' => ['Centré'], 'grand' => ['Nom en très grand']];
const LOOK_KEYS = ['layout' => LAYOUTS, 'palette' => PALETTES, 'font' => FONTS, 'cadre' => CADRES, 'entete' => ENTETES];
const THEMES = [
    'Cimaise' => ['accrochage', 'platre', 'syne', 'ombre', 'ligne'],
    'Cube blanc' => ['cartel', 'blanc', 'grotesque', 'aucun', 'ligne'],
    'Salon' => ['mosaique', 'bordeaux', 'garamond', 'dore', 'centre'],
    'Planche-contact' => ['planche', 'noir', 'mono', 'aucun', 'ligne'],
    'Placard' => ['affiche', 'brique', 'anton', 'aucun', 'grand'],
    "Cabinet d'estampes" => ['grille', 'ivoire', 'garamond', 'passe', 'centre'],
    'Nocturne' => ['accrochage', 'nuit', 'bodoni', 'aucun', 'centre'],
    'Inventaire' => ['index', 'perle', 'grotesque', 'aucun', 'ligne'],
    'Verrière' => ['mosaique', 'ciel', 'grotesque', 'ombre', 'ligne'],
    'Carnet' => ['cartel', 'tilleul', 'caveat', 'passe', 'ligne'],
    'Couture' => ['affiche', 'blanc', 'bodoni', 'aucun', 'centre'],
    'Grand bleu' => ['accrochage', 'outremer', 'syne', 'passe', 'ligne'],
    'Orangerie' => ['grille', 'sapin', 'bodoni', 'dore', 'ligne'],
    'Fanzine' => ['mosaique', 'lilas', 'anton', 'noir', 'grand'],
    'Registre' => ['index', 'graphite', 'mono', 'aucun', 'grand'],
    'Plein soleil' => ['planche', 'ocre', 'syne', 'ombre', 'grand'],
    'Revue' => ['cartel', 'ivoire', 'bodoni', 'noir', 'grand'],
    'Brume' => ['grille', 'perle', 'mono', 'ombre', 'centre'],
    "Cour d'école" => ['planche', 'ciel', 'caveat', 'passe', 'centre'],
    'Velours' => ['cartel', 'nuit', 'garamond', 'dore', 'ligne'],
];
function theme_look(string $name): array { return array_combine(array_keys(LOOK_KEYS), THEMES[$name] ?? THEMES['Cimaise']); }
function font_var(string $font): string { return 'var(--' . ($font === 'grotesque' ? 'hanken' : $font) . ')'; }

function slugify(string $s): string {
    $s = (string) preg_replace('~&([a-z]{1,2})(?:acute|breve|caron|cedil|circ|dot|grave|lig|macr|ogon|orn|ring|slash|strok|th|tilde|uml);~i', '$1', htmlentities($s, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    $s = trim((string) preg_replace('~[^a-z0-9]+~', '-', strtolower(html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8'))), '-');
    return rtrim(substr($s, 0, 40), '-');
}
// Pages de la plateforme et sous-domaines techniques : aucun artiste ne peut prendre ces noms.
const RESERVED = ['www', 'api', 'admin', 'administration', 'app', 'mail', 'mails', 'email', 'smtp', 'ftp', 'sftp', 'ssh', 'blog', 'aide', 'support', 'contact', 'cimaise', 'espace', 'connexion', 'deconnexion', 'inscription',
    'moderation', 'artistes', 'artiste', 'oeuvres', 'oeuvre', 'galerie', 'association', 'adherents', 'adhesion', 'boutique', 'test', 'webmail', 'imap', 'pop', 'pop3', 'autoconfig', 'autodiscover', 'static', 'assets', 'cdn', 'statut',
    'status', 'atelierdesbeauxarts', 'expositions', 'exposition', 'agenda', 'legal', 'certificat', 'certificats', 'signaler', 'suivre', 'desabonnement', 'mot-de-passe-oublie', 'reinitialiser', 'confirmer', 'installation', 'installer',
    'vues', 'images', 'css', 'js', 'fonts', 'demo', 'logo', 'sitemap', 'robots', 'favicon', 'index', 'securite', 'security', 'well-known', 'root', 'phpmyadmin', 'mysql', 'dev', 'staging', 'preprod', 'ns1', 'ns2', 'dns', 'ovh', 'maintenance', 'presse', 'actualites', 'compte'];
function slug_error(string $s): ?string {
    if (!preg_match('~^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$~D', $s)) return '3 à 40 caractères : lettres sans accent, chiffres et tirets.';
    if (in_array($s, RESERVED, true) || in_array($s, preg_split('~[\s,;]+~', strtolower(setting('adresses_reservees')), -1, PREG_SPLIT_NO_EMPTY), true)) return 'Cette adresse est réservée.';
    return null;
}
/** L'adresse est-elle libre pour ce compte ? Les anciennes adresses restent à leur propriétaire. */
function slug_free(string $s, int $uid = 0): bool {
    return !val('SELECT 1 FROM sites WHERE slug = ? AND user_id <> ?', [$s, $uid]) && !val('SELECT 1 FROM old_slugs WHERE slug = ? AND user_id <> ?', [$s, $uid])
        && !(pages_ready() && val('SELECT 1 FROM pages WHERE slug = ?', [$s]));
}

function work_path(array $w): string { return '/oeuvre/' . ltrim(slugify($w['title']) . '-' . $w['id'], '-'); }
function nb(float|int|string $n, string $lang = 'fr'): string {
    $n = (float) $n; $d = floor($n) == $n ? 0 : 1;
    return $lang === 'en' ? number_format($n, $d, '.', ',') : number_format($n, $d, ',', "\u{202f}");
}
function price(int $cents, string $lang = 'fr'): string {
    $d = $cents % 100 ? 2 : 0;
    return $lang === 'en' ? '€' . number_format($cents / 100, $d, '.', ',') : number_format($cents / 100, $d, ',', "\u{202f}") . "\u{a0}€";
}
function size_of(array $w, string $lang = 'fr'): string {
    $d = array_map(fn($k) => nb($w[$k], $lang), array_filter(['height', 'width', 'depth'], fn($k) => $w[$k] !== null));
    return $d ? implode("\u{a0}×\u{a0}", $d) . "\u{a0}cm" : '';
}
function join_(array $a, string $sep = ', '): string { return implode($sep, array_filter($a, fn($x) => $x !== null && $x !== '' && $x !== false)); }
function work_meta(array $w, string $lang = 'fr'): string { return join_([$w['technique'], size_of($w, $lang), $w['year']]); }
/** « Vendue » prime sur le prix ; un prix absent n'affiche rien. */
function work_deal(array $w, string $lang = 'fr'): string {
    if ($w['status'] !== 'disponible') return $lang === 'en' ? STATUS_EN[$w['status']] : STATUSES[$w['status']];
    return $w['price_cents'] !== null ? price((int) $w['price_cents'], $lang) : '';
}
function plural(int $n, string $one, ?string $many = null): string { return nb($n) . ' ' . ($n > 1 ? ($many ?? $one . 's') : $one); }
function cut(string $s, int $max): string { return mb_strlen($s) > $max ? preg_replace('~\s+\S*$~u', '', mb_substr($s, 0, $max)) . '…' : $s; }

/** Reconnaît un lien YouTube ou Vimeo. On ne garde que l'identifiant : aucune autre adresse n'est jamais intégrée. */
function parse_video(string $raw): ?array {
    $u = parse_url(preg_match('~^https?://~i', $raw) ? $raw : "https://$raw");
    if (!$u || empty($u['host'])) return null;
    $host = (string) preg_replace('~^(www|m)\.~', '', strtolower($u['host']));
    $path = $u['path'] ?? '';
    parse_str($u['query'] ?? '', $q);
    if (in_array($host, ['youtube.com', 'youtu.be', 'youtube-nocookie.com'], true)) {
        $id = $host === 'youtu.be' ? substr($path, 1) : ($q['v'] ?? (preg_match('~^/(?:shorts|embed|live)/([^/]+)~', $path, $m) ? $m[1] : ''));
        return is_string($id) && preg_match('~^[\w-]{11}$~D', $id) ? ['YouTube', "https://www.youtube-nocookie.com/embed/$id?autoplay=1&rel=0"] : null;
    }
    if (($host === 'vimeo.com' || $host === 'player.vimeo.com') && preg_match('~^/(?:video/)?(\d+)(?:/([0-9a-f]+))?/?$~D', $path, $m)) {
        $h = $m[2] ?? ($q['h'] ?? '');
        return ['Vimeo', "https://player.vimeo.com/video/{$m[1]}?dnt=1&autoplay=1" . (is_string($h) && preg_match('~^[0-9a-f]+$~D', $h) ? "&h=$h" : '')];
    }
    return null;
}
/** Adresse web saisie par un artiste : http(s) seulement, sinon null. */
function http_url(string $v): ?string {
    $v = preg_match('~^https?://~i', $v) ? $v : "https://$v";
    $u = parse_url($v);
    return $u && filter_var($v, FILTER_VALIDATE_URL) && empty($u['user']) && str_contains($u['host'] ?? '', '.') ? $v : null;
}
function real_day(string $v): bool { return (bool) preg_match('~^(20\d\d)-(\d\d)-(\d\d)$~D', $v, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]); }
