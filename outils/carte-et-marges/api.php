<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

force_https();
security_headers("default-src 'none'; frame-ancestors 'none'");
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400): void
{
    out(['error' => $msg], $code);
}

$me = current_user();
if (!$me) {
    fail('Session expirée, reconnectez-vous.', 401);
}
$action = (string) ($_GET['action'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
if ($post && !csrf_ok($_SERVER['HTTP_X_CSRF'] ?? null)) {
    fail('Jeton de sécurité invalide, rechargez la page.', 403);
}
$canWrite = in_array($me['role'], ['admin', 'editeur'], true);
$isAdmin = $me['role'] === 'admin';

$in = [];
if ($post && stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== false) {
    $raw = (string) file_get_contents('php://input', false, null, 0, MAX_STATE_BYTES * 2 + 1);
    if (strlen($raw) > MAX_STATE_BYTES * 2) {
        fail('Données trop volumineuses.', 413);
    }
    $in = json_decode($raw, true);
    if (!is_array($in)) {
        fail('Requête invalide.');
    }
}
function need(bool $cond, string $msg = 'Action réservée aux éditeurs.'): void
{
    if (!$cond) {
        fail($msg, 403);
    }
}
function valid_state($etat): string
{
    if (!is_string($etat) || strlen($etat) > MAX_STATE_BYTES) {
        fail('Données trop volumineuses ou invalides.', 413);
    }
    $d = json_decode($etat, true);
    if (!is_array($d) || !isset($d['plats']) || !is_array($d['plats'])) {
        fail('Données invalides.');
    }
    return $etat;
}
function user_list(): array
{
    $r = [];
    foreach (users() as $l => $u) {
        $r[] = ['login' => (string) $l, 'role' => $u['role'], 'created' => $u['created'] ?? ''];
    }
    return $r;
}

switch ($action) {
    case 'load':
        $s = read_json('etat.json', null);
        out(['etat' => $s['etat'] ?? null, 'version' => (int) ($s['version'] ?? 0), 'user' => $me,
            'public' => is_file(data_path('public/carte.html'))]);

    case 'version':
        $s = read_json('etat.json', null);
        out(['version' => (int) ($s['version'] ?? 0)]);

    case 'save':
        need($post && $canWrite);
        $etat = valid_state($in['etat'] ?? null);
        $expected = (int) ($in['version'] ?? -1);
        with_lock(function () use ($etat, $expected, $me) {
            $cur = read_json('etat.json', ['version' => 0, 'etat' => null]);
            if ((int) $cur['version'] !== $expected) {
                out(['error' => 'conflit', 'etat' => $cur['etat'], 'version' => (int) $cur['version']], 409);
            }
            $new = ['version' => (int) $cur['version'] + 1, 'etat' => $etat, 'maj' => date('c'), 'par' => $me['login']];
            write_json('etat.json', $new);
            daily_backup($new);
            out(['version' => $new['version']]);
        });
        break;

    case 'versions':
        $list = [];
        foreach (glob(data_path('versions/*.json')) ?: [] as $f) {
            $v = json_decode((string) file_get_contents($f), true);
            if (is_array($v) && isset($v['etat'])) {
                $list[] = $v;
            }
        }
        usort($list, fn($a, $b) => strcmp((string) $b['date'], (string) $a['date']));
        out(['versions' => $list]);

    case 'saveVersion':
        need($post && $canWrite);
        $etat = valid_state($in['etat'] ?? null);
        if (count(glob(data_path('versions/*.json')) ?: []) >= 60) {
            fail('60 versions au maximum : supprimez-en une.');
        }
        $id = bin2hex(random_bytes(8));
        $nom = mb_substr(trim((string) ($in['nom'] ?? '')), 0, 100) ?: 'Version du ' . date('d/m/Y');
        write_json('versions/' . $id . '.json', ['id' => $id, 'nom' => $nom, 'date' => date('c'), 'par' => $me['login'], 'etat' => $etat]);
        out(['id' => $id]);

    case 'delVersion':
        need($post && $canWrite);
        $id = (string) ($in['id'] ?? '');
        if (!preg_match('/^[a-f0-9]{16}$/', $id)) {
            fail('Version inconnue.', 404);
        }
        @unlink(data_path('versions/' . $id . '.json'));
        out(['ok' => true]);

    case 'photo':
        need($post && $canWrite);
        $f = $_FILES['f'] ?? null;
        if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
            fail('Fichier non reçu.');
        }
        if ($f['size'] > 10 * 1024 * 1024) {
            fail('Image trop lourde (10 Mo maximum).', 413);
        }
        $info = @getimagesize($f['tmp_name']);
        if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF], true) || $info[0] * $info[1] > 40000000) {
            fail('Format d\'image non accepté (JPEG, PNG, WebP ou GIF).');
        }
        if (!function_exists('imagecreatefromstring')) {
            fail('Extension GD absente sur le serveur.', 500);
        }
        $img = @imagecreatefromstring((string) file_get_contents($f['tmp_name']));
        if (!$img) {
            fail('Image illisible.');
        }
        // Ré-encodage systématique : supprime toute donnée cachée dans le fichier.
        $w = imagesx($img);
        $hgt = imagesy($img);
        $k = min(1, 1600 / max($w, $hgt));
        $out = imagecreatetruecolor(max(1, (int) round($w * $k)), max(1, (int) round($hgt * $k)));
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
        imagecopyresampled($out, $img, 0, 0, 0, 0, imagesx($out), imagesy($out), $w, $hgt);
        $id = bin2hex(random_bytes(16));
        if (!is_dir(data_path('photos'))) {
            mkdir(data_path('photos'), 0750, true);
        }
        imagejpeg($out, data_path('photos/' . $id . '.jpg'), 82);
        out(['url' => 'photo.php?id=' . $id]);

    case 'publish':
        need($post && $canWrite);
        $html = $in['html'] ?? null;
        if (!is_string($html) || strlen($html) > 1500000) {
            fail('Carte invalide ou trop lourde.');
        }
        if (!is_dir(data_path('public'))) {
            mkdir(data_path('public'), 0750, true);
        }
        file_put_contents(data_path('public/carte.html'), $html, LOCK_EX);
        out(['ok' => true]);

    case 'unpublish':
        need($post && $canWrite);
        @unlink(data_path('public/carte.html'));
        out(['ok' => true]);

    case 'users':
        need($isAdmin, 'Réservé à l\'administrateur.');
        out(['users' => user_list()]);

    case 'addUser':
        need($post && $isAdmin, 'Réservé à l\'administrateur.');
        $login = trim((string) ($in['login'] ?? ''));
        $pw = (string) ($in['password'] ?? '');
        $role = (string) ($in['role'] ?? '');
        if (!preg_match(LOGIN_RE, $login)) {
            fail('Identifiant : 2 à 40 caractères, lettres, chiffres, point, tiret.');
        }
        if (strlen($pw) < MIN_PASSWORD) {
            fail('Mot de passe : ' . MIN_PASSWORD . ' caractères minimum.');
        }
        if (!in_array($role, ROLES, true)) {
            fail('Rôle inconnu.');
        }
        with_lock(function () use ($login, $pw, $role) {
            $all = users();
            if (isset($all[$login])) {
                fail('Cet identifiant existe déjà.');
            }
            $all[$login] = ['hash' => password_hash($pw, PASSWORD_DEFAULT), 'role' => $role, 'since' => time() - 1, 'created' => date('c')];
            save_users($all);
        });
        out(['users' => user_list()]);

    case 'delUser':
        need($post && $isAdmin, 'Réservé à l\'administrateur.');
        $login = (string) ($in['login'] ?? '');
        if ($login === $me['login']) {
            fail('Vous ne pouvez pas supprimer votre propre compte.');
        }
        with_lock(function () use ($login) {
            $all = users();
            unset($all[$login]);
            save_users($all);
        });
        out(['users' => user_list()]);

    case 'password':
        need($post);
        $old = (string) ($in['old'] ?? '');
        $new = (string) ($in['new'] ?? '');
        $keys = ['pw|' . $me['login']];
        if (locked_out($keys)) {
            fail('Trop de tentatives, réessayez dans 15 minutes.', 429);
        }
        if (strlen($new) < MIN_PASSWORD) {
            fail('Nouveau mot de passe : ' . MIN_PASSWORD . ' caractères minimum.');
        }
        $all = users();
        if (!password_verify($old, $all[$me['login']]['hash'] ?? '')) {
            note_failure($keys);
            fail('Mot de passe actuel incorrect.', 403);
        }
        $all[$me['login']]['hash'] = password_hash($new, PASSWORD_DEFAULT);
        $all[$me['login']]['since'] = time() - 1;
        save_users($all);
        log_in($me['login']);
        out(['ok' => true, 'csrf' => $_SESSION['csrf']]);

    default:
        fail('Action inconnue.', 404);
}
