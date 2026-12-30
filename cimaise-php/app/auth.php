<?php
declare(strict_types=1);

const ROLES = [
    'artiste' => ['Artiste', "Son site et son espace, rien d'autre."],
    'moderateur' => ['Modération', 'Signalements, contenus, suspension de sites, agenda, expositions et certificats.'],
    'gestionnaire' => ['Adhésions', 'Liste des adhérents, cotisations, invitations et relances.'],
    'admin' => ['Administration', 'Accès complet, y compris équipe, réglages, sauvegardes et journal.'],
];
const PERMS = [
    'moderateur' => ['tableau', 'sites', 'contenus', 'signalements', 'agenda', 'expositions', 'certificats', 'pages', 'messages'],
    'gestionnaire' => ['tableau', 'sites', 'adherents', 'messages', 'annonces'],
    'admin' => ['tableau', 'sites', 'contenus', 'signalements', 'agenda', 'expositions', 'certificats', 'pages', 'messages', 'annonces', 'adherents', 'comptes', 'adresses', 'emails', 'equipe', 'reglages', 'journal', 'sauvegardes', 'systeme'],
];
function can(string $perm, ?array $u = null): bool { $u ??= user(); return $u && in_array($perm, PERMS[$u['role']] ?? [], true); }
function is_team(?array $u): bool { return $u && $u['role'] !== 'artiste'; }

// Mots de passe : Argon2id quand le serveur le propose, sinon bcrypt. Le condensé préalable évite la limite de 72 octets de bcrypt.
function pw_algo(): string { return defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT; }
function pw_prep(string $p): string { return base64_encode(hash('sha384', $p, true)); }
function pw_hash(string $p): string { return password_hash(pw_prep($p), pw_algo()); }
/** Vérifie toujours une empreinte, même sans compte : la durée ne révèle pas si l'adresse existe. */
function pw_check(string $p, ?string $hash): bool {
    static $dummy = null;
    $ok = password_verify(pw_prep(substr($p, 0, 1000)), $hash ?: ($dummy ??= pw_hash('compte inexistant')));
    return $ok && (bool) $hash;
}
function pw_error(string $p, string $email = '', string $name = '', bool $team = false): ?string {
    $min = $team ? 14 : 10;
    if (mb_strlen($p) < $min) return "$min caractères au minimum.";
    if (mb_strlen($p) > 200) return '200 caractères au maximum.';
    $l = mb_strtolower($p);
    $flat = strtr($l, ['@' => 'a', '0' => 'o', '1' => 'i', '3' => 'e', '$' => 's', '5' => 's']);
    foreach (['motdepasse', 'password', 'azerty', 'qwerty', 'cimaise', 'atelierdesbeauxarts', 'bonjour', 'administrateur', 'jetaime', 'iloveyou', 'soleil', 'doudou', 'loulou'] as $w)
        if (str_contains($l, $w) || str_contains($flat, $w)) { if (mb_strlen(str_replace($w, '', $flat)) < 8) return 'Trop courant : un robot le trouverait vite. Trois ou quatre mots sans rapport font un bon mot de passe.'; }
    if (count(array_unique(mb_str_split($l))) < 5 || ctype_digit($p) || str_contains('abcdefghijklmnopqrstuvwxyz0123456789', $l)) return 'Trop simple : mélangez des mots, des chiffres ou des signes.';
    foreach ([strstr($email, '@', true) ?: '', str_replace(' ', '', mb_strtolower($name))] as $me)
        if (mb_strlen($me) > 4 && str_contains($l, mb_strtolower($me)) && mb_strlen($l) - mb_strlen($me) < 8) return 'Trop proche de votre nom ou de votre e-mail.';
    return null;
}

function cookie_name(string $n): string { return (is_https() ? '__Host-' : '') . $n; }
function put_cookie(string $n, string $v, int $expires): void {
    setcookie(cookie_name($n), $v, ['expires' => $expires, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
}

/** Session en cours, même si le second facteur manque encore. */
function session(bool $reload = false): ?array {
    static $s = false;
    if ($s !== false && !$reload) return $s;
    $t = $_COOKIE[cookie_name('cimaise')] ?? '';
    if (!is_string($t) || strlen($t) !== 43 || !installed()) return $s = null;
    $s = row('SELECT s.id AS sid, s.csrf, s.complete, s.confirmed_at, s.last_at, s.flash, u.id, u.email, u.name, u.role, u.totp_on, u.totp_secret, u.totp_step, u.password_hash
              FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.disabled = 0', [sha($t)]);
    // L'équipe est déconnectée après deux heures d'inactivité, les artistes après trente jours.
    if ($s && strtotime($s['last_at']) < time() - ($s['role'] === 'artiste' ? 30 * 86400 : 7200)) {
        run('DELETE FROM sessions WHERE id = ?', [$s['sid']]);
        $s = null;
    }
    if ($s && strtotime($s['last_at']) < time() - 60) run('UPDATE sessions SET last_at = NOW() WHERE id = ?', [$s['sid']]);
    return $s;
}
function user(): ?array { $s = session(); return $s && $s['complete'] ? $s : null; }

function start_session(array $u, bool $complete): void {
    if ($old = session()) run('DELETE FROM sessions WHERE id = ?', [$old['sid']]); // Un nouveau jeton à chaque étape.
    $t = token();
    $life = !$complete ? 900 : ($u['role'] === 'artiste' ? 90 * 86400 : 12 * 3600);
    run('INSERT INTO sessions (token_hash, user_id, csrf, complete, confirmed_at, expires_at, ip, agent) VALUES (?, ?, ?, ?, ?, NOW() + INTERVAL ? SECOND, ?, ?)',
        [sha($t), $u['id'], token(), $complete, $complete ? date('Y-m-d H:i:s') : null, $life, client_ip(), agent()]);
    put_cookie('cimaise', $t, $complete && $u['role'] === 'artiste' ? time() + $life : 0);
    $_COOKIE[cookie_name('cimaise')] = $t;
    session(true);
    if ($complete) after_login($u);
}
function end_session(): void {
    if ($s = session()) run('DELETE FROM sessions WHERE id = ?', [$s['sid']]);
    put_cookie('cimaise', '', 1);
    unset($_COOKIE[cookie_name('cimaise')]);
    session(true);
}
function known_device(int $uid): bool {
    $d = $_COOKIE[cookie_name('appareil')] ?? '';
    return is_string($d) && strlen($d) === 43 && val('SELECT 1 FROM devices WHERE user_id = ? AND hash = ?', [$uid, sha($d)]);
}
/** Connexion réussie : prévient le titulaire si l'appareil est nouveau. */
function after_login(array $u): void {
    $first = !val('SELECT last_login_at FROM users WHERE id = ?', [$u['id']]);
    $known = known_device((int) $u['id']);
    $d = $_COOKIE[cookie_name('appareil')] ?? '';
    if (!is_string($d) || strlen($d) !== 43) $d = token();
    put_cookie('appareil', $d, time() + 390 * 86400);
    run('INSERT INTO devices (user_id, hash, last_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE last_at = NOW()', [$u['id'], sha($d)]);
    run('UPDATE users SET last_login_at = NOW() WHERE id = ?', [$u['id']]);
    audit('connexion', $u['email'], $known || $first ? '' : 'Nouvel appareil', $u);
    if (!$known && !$first) send_mail('securite', $u['email'], 'Nouvelle connexion à votre compte', "Bonjour,\n\nVotre compte " . setting('nom') . ' vient de s\'ouvrir sur un appareil que nous ne connaissions pas, le ' . day(date('Y-m-d')) . ' à ' . date('H:i') . ".\n\nSi c'est vous, tout va bien.\n\nSinon, changez tout de suite votre mot de passe : les autres appareils seront déconnectés.\n" . url('/mot-de-passe-oublie'));
}
function kill_sessions(int $uid, ?int $except = null): int { return run('DELETE FROM sessions WHERE user_id = ? AND id <> ?', [$uid, $except ?? 0])->rowCount(); }

function require_user(): array {
    if ($u = user()) return $u;
    if (method() === 'GET') redirect('/connexion?vers=' . rawurlencode($_SERVER['REQUEST_URI'] ?? '/espace'));
    redirect('/connexion');
}
function own_site(int $uid): ?array { return row('SELECT s.*, ' . sql_active('s.user_id') . ' AS active FROM sites s WHERE s.user_id = ?', [$uid]); }
/** Compte ayant un site. L'équipe peut ne pas en avoir. */
function require_artist(): array {
    $u = require_user();
    $s = own_site((int) $u['id']);
    if (!$s) redirect('/admin');
    return [$u, $s];
}
/** Page d'administration : bon rôle, double authentification active, et mot de passe récent pour les actions sensibles. */
function require_perm(string $perm, bool $sensitive = false): array {
    $u = user();
    if (!$u) return require_user();
    if (!is_team($u)) not_found(); // On ne confirme pas l'existence de l'administration.
    if (!$u['totp_on']) redirect('/espace/securite?obligatoire=1');
    if (!can($perm, $u)) denied();
    if ($sensitive) require_recent($u);
    return $u;
}
function is_recent(array $u): bool { return $u['confirmed_at'] && strtotime($u['confirmed_at']) > time() - 1800; }
function require_recent(array $u): void {
    if (is_recent($u)) return;
    if (method() !== 'GET') flash("Par sécurité, confirmez votre identité puis recommencez.", 'bad');
    redirect('/confirmer?vers=' . rawurlencode(method() === 'GET' ? $_SERVER['REQUEST_URI'] : strtok($_SERVER['REQUEST_URI'], '?')));
}
/** Chemin interne uniquement : jamais de renvoi vers un autre site. */
function safe_path(mixed $p, string $default): string {
    return is_string($p) && preg_match('~^/(?![/\\\\])[\x21-\x5b\x5d-\x7e]*$~D', $p) ? $p : $default;
}

/** Lien à usage unique pour choisir un mot de passe. Seule son empreinte est gardée. */
function reset_link(int $uid, int $hours): string {
    $t = token();
    run('DELETE FROM password_resets WHERE user_id = ? OR expires_at < NOW()', [$uid]);
    run('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? HOUR)', [sha($t), $uid, $hours]);
    return url('/reinitialiser?jeton=' . $t);
}
/** Vérifie le code de l'application ou un code de secours. */
function second_factor(array $u, string $code): bool {
    $code = strtoupper((string) preg_replace('~[\s-]~', '', $code));
    if (preg_match('~^\d{6}$~D', $code)) {
        $step = totp_check(unseal($u['totp_secret']), $code, (int) val('SELECT totp_step FROM users WHERE id = ?', [$u['id']]));
        return $step && run('UPDATE users SET totp_step = ? WHERE id = ? AND totp_step < ?', [$step, $u['id'], $step])->rowCount() === 1;
    }
    if (strlen($code) !== 10) return false;
    $ok = run('DELETE FROM recovery_codes WHERE user_id = ? AND hash = ?', [$u['id'], hash_hmac('sha256', $code, config('cle'))])->rowCount() === 1;
    if ($ok) audit('code-de-secours', $u['email'], '', $u);
    return $ok;
}
function new_recovery_codes(int $uid): array {
    run('DELETE FROM recovery_codes WHERE user_id = ?', [$uid]);
    $out = [];
    for ($i = 0; $i < 10; $i++) {
        $c = '';
        for ($j = 0; $j < 10; $j++) $c .= LETTERS[random_int(0, 31)];
        run('INSERT INTO recovery_codes (user_id, hash) VALUES (?, ?)', [$uid, hash_hmac('sha256', $c, config('cle'))]);
        $out[] = substr($c, 0, 5) . '-' . substr($c, 5);
    }
    return $out;
}
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sans I, O, 0 ni 1, qui se confondent.

function flash(string $text, string $kind = 'ok'): void {
    if ($s = session()) run('UPDATE sessions SET flash = ? WHERE id = ?', [json_encode([$kind, mb_substr($text, 0, 400)], JSON_UNESCAPED_UNICODE), $s['sid']]);
}
function take_flash(): string {
    $s = session();
    if (!$s) return '';
    $f = json_decode((string) val('SELECT flash FROM sessions WHERE id = ?', [$s['sid']]), true);
    if (!$f) return '';
    run("UPDATE sessions SET flash = '' WHERE id = ?", [$s['sid']]);
    return '<p class="notice ' . ($f[0] === 'ok' ? 'ok' : 'bad') . '" role="status">' . h($f[1]) . '</p>';
}
