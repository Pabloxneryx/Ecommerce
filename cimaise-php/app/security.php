<?php
declare(strict_types=1);

/** Échappement : tout texte affiché passe par ici. */
function h(mixed $s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8'); }
function sha(string $s): string { return hash('sha256', $s); }
function token(): string { return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '='); }
function nonce(): string { static $n = null; return $n ??= base64_encode(random_bytes(18)); }

/**
 * Style propre à un élément (couleur d'un thème, proportions d'une image). La politique de sécurité interdit
 * les attributs style : la règle part dans une feuille signée, en tête de page.
 */
function st(string $css): string {
    global $sheet;
    $sheet ??= [];
    $sheet[$css] ??= count($sheet) + 1;
    return ' data-s="' . $sheet[$css] . '"';
}
function sheet(): string {
    global $sheet;
    $out = '';
    foreach ($sheet ?? [] as $css => $n) $out .= "[data-s=\"$n\"]{" . str_replace(['<', '{', '}'], '', (string) $css) . '}';
    return $out ? '<style nonce="' . nonce() . "\">$out</style>" : '';
}

function is_https(): bool {
    if (in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true) || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443') return true;
    // Hébergeur qui déchiffre en amont : pris en compte seulement si l'installation l'a constaté (« proxy » dans config.php).
    return config('proxy', !installed()) === true && ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}
function method(): string { return $_SERVER['REQUEST_METHOD'] ?? 'GET'; }
/** L'adresse vue par le serveur. Les en-têtes X-Forwarded-For, falsifiables, sont ignorés. */
function client_ip(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? ''); }
function agent(): string { return mb_substr((string) @mb_convert_encoding($_SERVER['HTTP_USER_AGENT'] ?? '', 'UTF-8', 'UTF-8'), 0, 255); }
/** Empreinte de l'adresse IP, salée et différente chaque jour : l'adresse elle-même n'est pas gardée. En IPv6, le réseau compte pour une personne. */
function client_key(): string {
    $ip = client_ip();
    if (str_contains($ip, ':')) $ip = bin2hex(substr((string) @inet_pton($ip), 0, 8));
    return substr(hash_hmac('sha256', date('Y-m-d') . ' ' . $ip, (string) config('cle', 'x')), 0, 24);
}

function security_headers(): void {
    header_remove('X-Powered-By');
    header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'nonce-" . nonce() . "'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; form-action 'self'; "
        . "frame-src https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; manifest-src 'none'; require-trusted-types-for 'script'; trusted-types 'none'" . (is_https() ? '; upgrade-insecure-requests' : ''));
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Resource-Policy: same-site');
    header('X-Permitted-Cross-Domain-Policies: none');
    if (is_https()) header('Strict-Transport-Security: max-age=31536000');
}

/** Un formulaire doit venir du même site. Refus par défaut si le navigateur ne dit rien. */
function same_origin(): bool {
    $site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? null;
    if ($site !== null) return $site === 'same-origin';
    $o = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
    $p = parse_url($o);
    if (empty($p['host'])) return false;
    return strtolower($p['host'] . (isset($p['port']) ? ':' . $p['port'] : '')) === strtolower($_SERVER['HTTP_HOST'] ?? '');
}

/** Compte une tentative ; renvoie false une fois la limite dépassée. */
function allow(string $key, int $max, int $minutes): bool {
    run('INSERT INTO rate_limits (name, hits, reset_at) VALUES (?, 1, NOW() + INTERVAL ? MINUTE)
         ON DUPLICATE KEY UPDATE hits = IF(reset_at < NOW(), 1, hits + 1), reset_at = IF(reset_at < NOW(), VALUES(reset_at), reset_at)', [substr($key, 0, 160), $minutes]);
    return (int) val('SELECT hits FROM rate_limits WHERE name = ?', [substr($key, 0, 160)]) <= $max;
}
function forgive(string $key): void { run('DELETE FROM rate_limits WHERE name = ?', [$key]); }

/** Journal de sécurité. */
function audit(string $action, string $target = '', string $detail = '', ?array $who = null): void {
    $who ??= PHP_SAPI === 'cli' ? null : user();
    run('INSERT INTO audit (user_id, who, action, target, detail, ip) VALUES (?, ?, ?, ?, ?, ?)',
        [$who['id'] ?? null, $who['email'] ?? (PHP_SAPI === 'cli' ? 'tâche planifiée' : ''), $action, mb_substr($target, 0, 254), mb_substr($detail, 0, 1000), client_ip()]);
}

// Codes à usage unique (RFC 6238), compatibles avec toutes les applications d'authentification.
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function totp_new(): string { $s = ''; for ($i = 0; $i < 32; $i++) $s .= B32[random_int(0, 31)]; return $s; }
function b32decode(string $s): string {
    $bits = '';
    foreach (str_split($s) as $c) $bits .= str_pad(decbin((int) strpos(B32, $c)), 5, '0', STR_PAD_LEFT);
    $out = '';
    foreach (str_split($bits, 8) as $b) if (strlen($b) === 8) $out .= chr((int) bindec($b));
    return $out;
}
function totp_at(string $secret, int $step): string {
    $m = hash_hmac('sha1', pack('J', $step), b32decode($secret), true);
    $o = ord($m[19]) & 15;
    return str_pad((string) ((unpack('N', substr($m, $o, 4))[1] & 0x7fffffff) % 1000000), 6, '0', STR_PAD_LEFT);
}
/** Renvoie le pas de temps du code accepté, ou 0. Un code déjà utilisé est refusé. */
function totp_check(string $secret, string $code, int $last = 0): int {
    $now = intdiv(time(), 30);
    $found = 0;
    foreach ([$now - 1, $now, $now + 1] as $s) if ($s > $last && hash_equals(totp_at($secret, $s), $code)) $found = $s;
    return $found;
}
