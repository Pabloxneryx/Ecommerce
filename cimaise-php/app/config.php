<?php
declare(strict_types=1);

/** Fichier écrit par l'installation : accès à la base, adresse du site, clé de chiffrement. */
function config(string $k, mixed $default = null): mixed {
    static $c = null;
    $c ??= is_file(ROOT . '/config/config.php') ? require ROOT . '/config/config.php' : [];
    return $c[$k] ?? $default;
}
function installed(): bool { return config('cle') !== null; }

/** Réglages modifiables dans l'administration, avec leurs valeurs de départ. */
const SETTINGS = [
    'nom' => 'Cimaise',
    'association' => "l'Atelier des Beaux-Arts",
    'lien_association' => 'https://www.atelierdesbeauxarts.fr',
    'description' => "Créez votre site d'artiste : accrochez vos œuvres, choisissez la couleur du mur, recevez les demandes des collectionneurs.",
    'inscriptions' => '1',
    'masquer_moteurs' => '1',
    'maintenance' => '0',
    'maintenance_texte' => 'Le site revient dans un moment.',
    'delai' => '30',
    'annonce' => '',
    'relances' => '1',
    'adresses_reservees' => '',
    'max_oeuvres' => '200',
    'max_images' => '600',
    'mail_mode' => 'php',
    'mail_from' => '',
    'smtp_hote' => 'ssl0.ovh.net',
    'smtp_port' => '465',
    'smtp_compte' => '',
    'smtp_secret' => '',
    'mail_par_heure' => '150',
    'legal_editeur' => 'À compléter : nom de l\'association, forme juridique, numéro RNA ou SIREN',
    'legal_adresse' => 'À compléter : adresse postale',
    'legal_email' => 'À compléter : adresse e-mail de contact',
    'legal_directeur' => 'À compléter : nom du directeur ou de la directrice de la publication',
    'legal_hebergeur' => "OVH SAS\n2 rue Kellermann, 59100 Roubaix, France\nTéléphone : 1007",
    'conditions_plus' => '',
    'confidentialite_plus' => '',
];
function settings(bool $reload = false): array {
    static $s = null;
    if ($s === null || $reload) {
        $s = SETTINGS;
        foreach (rows('SELECT name, value FROM settings') as $r) $s[$r['name']] = $r['value'];
    }
    return $s;
}
function setting(string $k): string { return installed() ? (string) (settings()[$k] ?? '') : (string) (SETTINGS[$k] ?? ''); }
function set_setting(string $k, string $v): void {
    run('INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [$k, $v]);
    settings(true);
}
function asso(bool $capital = false): string { $a = setting('association'); return $capital ? mb_strtoupper(mb_substr($a, 0, 1)) . mb_substr($a, 1) : $a; }

/** Adresse complète d'une page de la plateforme. */
function url(string $path = ''): string { return config('url') . $path; }
/** Adresse publique du site d'un artiste, selon que son sous-domaine est activé ou non. */
function site_url(array $s): string {
    return !empty($s['subdomain']) && config('base') ? 'https://' . $s['slug'] . '.' . config('base') : url('/' . $s['slug']);
}
function bare(string $url): string { return (string) preg_replace('~^https?://~', '', $url); }

/** Chiffrement des secrets gardés en base (mot de passe SMTP, double authentification). */
function seal(string $s): string {
    $n = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    return base64_encode($n . sodium_crypto_secretbox($s, $n, sodium_hex2bin(config('cle'))));
}
function unseal(string $s): string {
    $b = (string) base64_decode($s, true);
    if (strlen($b) < 40) return '';
    return (string) sodium_crypto_secretbox_open(substr($b, 24), substr($b, 0, 24), sodium_hex2bin(config('cle')));
}
