<?php
declare(strict_types=1);

if (PHP_VERSION_ID < 70400) {
    http_response_code(500);
    exit('PHP 7.4 ou plus récent est requis (réglez la version dans le fichier .ovhconfig).');
}

const MAX_STATE_BYTES = 3000000;
const LOGIN_RE = '/^[A-Za-z0-9._-]{2,40}$/';
const MIN_PASSWORD = 10;
const ROLES = ['admin', 'editeur', 'lecteur'];

$GLOBALS['CFG'] = require __DIR__ . '/config.php';

function cfg(string $k)
{
    return $GLOBALS['CFG'][$k] ?? null;
}

function data_dir(): string
{
    $d = rtrim((string) cfg('data_dir'), '/');
    if (!is_dir($d)) {
        if (!@mkdir($d, 0750, true)) {
            http_response_code(500);
            exit('Impossible de créer le dossier de données. Vérifiez « data_dir » dans config.php.');
        }
    }
    if (!is_file($d . '/.htaccess')) {
        @file_put_contents($d . '/.htaccess', "Require all denied\n<IfModule !mod_authz_core.c>\nOrder deny,allow\nDeny from all\n</IfModule>\n");
    }
    return $d;
}

function data_path(string $rel): string
{
    return data_dir() . '/' . $rel;
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off')
        || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443';
}

function base_path(): string
{
    $p = str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/')));
    return rtrim($p, '/') . '/';
}

function force_https(): void
{
    if (cfg('force_https') && !is_https() && PHP_SAPI !== 'cli') {
        $host = preg_replace('/[^A-Za-z0-9.:\-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''));
        header('Location: https://' . $host . ($_SERVER['REQUEST_URI'] ?? '/'), true, 301);
        exit;
    }
}

function security_headers(string $csp = ''): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: same-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    if (is_https()) {
        header('Strict-Transport-Security: max-age=31536000');
    }
    header('Content-Security-Policy: ' . ($csp !== '' ? $csp :
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"));
}

/* ---------- fichiers JSON ---------- */
function read_json(string $rel, $default = null)
{
    $f = data_path($rel);
    if (!is_file($f)) {
        return $default;
    }
    $j = json_decode((string) file_get_contents($f), true);
    return $j === null ? $default : $j;
}

function write_json(string $rel, $data): void
{
    $f = data_path($rel);
    $dir = dirname($f);
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX) === false) {
        throw new RuntimeException('Écriture impossible');
    }
    @chmod($tmp, 0640);
    rename($tmp, $f);
}

function with_lock(callable $fn)
{
    $h = fopen(data_path('.lock'), 'c');
    flock($h, LOCK_EX);
    try {
        return $fn();
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

/* ---------- comptes ---------- */
function users(): array
{
    $u = read_json('users.json', []);
    return is_array($u) ? $u : [];
}

function save_users(array $u): void
{
    write_json('users.json', $u);
}

function is_installed(): bool
{
    return count(users()) > 0;
}

/* ---------- session ---------- */
function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $hours = max(1, (int) cfg('session_hours'));
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', (string) ($hours * 3600));
    $sd = data_path('sessions');
    if (!is_dir($sd)) {
        mkdir($sd, 0700, true);
    }
    session_save_path($sd);
    session_name('CMSESS');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => base_path(),
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
    if (isset($_SESSION['t']) && time() - (int) $_SESSION['t'] > $hours * 3600) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['t'] = time();
}

function current_user(): ?array
{
    start_session();
    $l = $_SESSION['login'] ?? null;
    if (!is_string($l)) {
        return null;
    }
    $u = users()[$l] ?? null;
    if (!$u || ($u['since'] ?? 0) > ($_SESSION['since'] ?? 0)) {
        return null; // compte supprimé ou mot de passe changé depuis la connexion
    }
    return ['login' => $l, 'role' => $u['role']];
}

function log_in(string $login): void
{
    session_regenerate_id(true);
    $_SESSION['login'] = $login;
    $_SESSION['since'] = time();
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function csrf_token(): string
{
    start_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_ok(?string $t): bool
{
    return is_string($t) && hash_equals(csrf_token(), $t);
}

/* ---------- limitation des tentatives ---------- */
function attempt_file(string $who): string
{
    return 'attempts/' . hash('sha256', $who) . '.json';
}

function locked_out(array $keys): int
{
    foreach ($keys as $k) {
        $a = read_json(attempt_file($k), ['n' => 0, 't' => 0]);
        $wait = 900 - (time() - (int) $a['t']);
        if ((int) $a['n'] >= 5 && $wait > 0) {
            return $wait;
        }
    }
    return 0;
}

function note_failure(array $keys): void
{
    foreach ($keys as $k) {
        $a = read_json(attempt_file($k), ['n' => 0, 't' => 0]);
        if (time() - (int) $a['t'] > 900) {
            $a = ['n' => 0, 't' => time()];
        }
        $a['n'] = (int) $a['n'] + 1;
        $a['t'] = time();
        write_json(attempt_file($k), $a);
    }
}

function clear_failures(array $keys): void
{
    foreach ($keys as $k) {
        @unlink(data_path(attempt_file($k)));
    }
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'inconnu');
}

function h(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/* ---------- sauvegarde quotidienne ---------- */
function daily_backup(array $state): void
{
    $f = 'backups/etat-' . date('Y-m-d') . '.json';
    if (!is_file(data_path($f))) {
        write_json($f, $state);
        $all = glob(data_path('backups/etat-*.json')) ?: [];
        sort($all);
        $keep = max(1, (int) cfg('backups_kept'));
        foreach (array_slice($all, 0, max(0, count($all) - $keep)) as $old) {
            @unlink($old);
        }
    }
}
