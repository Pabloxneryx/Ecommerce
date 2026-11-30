<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

force_https();
security_headers();
header('Cache-Control: no-store');
start_session();

$installed = is_installed();
$flash = $_SESSION['flash'] ?? '';
unset($_SESSION['flash']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $act = (string) ($_POST['act'] ?? '');
    if (!csrf_ok($_POST['csrf'] ?? null)) {
        $_SESSION['flash'] = 'Le formulaire a expiré, recommencez.';
    } elseif ($act === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['flash'] = 'Vous êtes déconnecté.';
    } elseif ($act === 'setup' && !$installed) {
        $key = (string) ($_POST['key'] ?? '');
        $login = trim((string) ($_POST['login'] ?? ''));
        $pw = (string) ($_POST['password'] ?? '');
        $keys = ['setup|' . client_ip()];
        if ($wait = locked_out($keys)) {
            $_SESSION['flash'] = 'Trop de tentatives. Réessayez dans ' . ceil($wait / 60) . ' min.';
        } elseif (cfg('setup_key') === 'CHANGEZ-MOI' || strlen((string) cfg('setup_key')) < 12) {
            $_SESSION['flash'] = 'Choisissez d\'abord une clé d\'installation (12 caractères ou plus) dans config.php.';
        } elseif (!hash_equals((string) cfg('setup_key'), $key)) {
            note_failure($keys);
            usleep(random_int(400000, 900000));
            $_SESSION['flash'] = 'Clé d\'installation incorrecte.';
        } elseif (!preg_match(LOGIN_RE, $login)) {
            $_SESSION['flash'] = 'Identifiant : 2 à 40 caractères, lettres, chiffres, point, tiret.';
        } elseif (strlen($pw) < MIN_PASSWORD) {
            $_SESSION['flash'] = 'Le mot de passe doit faire au moins ' . MIN_PASSWORD . ' caractères.';
        } elseif ($pw !== (string) ($_POST['password2'] ?? '')) {
            $_SESSION['flash'] = 'Les deux mots de passe ne correspondent pas.';
        } else {
            with_lock(function () use ($login, $pw) {
                if (!is_installed()) {
                    save_users([$login => ['hash' => password_hash($pw, PASSWORD_DEFAULT), 'role' => 'admin', 'since' => time() - 1, 'created' => date('c')]]);
                }
            });
            clear_failures($keys);
            log_in($login);
        }
    } elseif ($act === 'login' && $installed) {
        $login = trim((string) ($_POST['login'] ?? ''));
        $pw = (string) ($_POST['password'] ?? '');
        $keys = ['ip|' . client_ip(), 'login|' . strtolower($login)];
        if ($wait = locked_out($keys)) {
            $_SESSION['flash'] = 'Trop de tentatives. Réessayez dans ' . ceil($wait / 60) . ' min.';
        } else {
            $all = users();
            $u = $all[$login] ?? null;
            // Vérification toujours effectuée pour ne pas révéler si l'identifiant existe.
            $ok = password_verify($pw, $u['hash'] ?? '$2y$10$BXS./d3ChWUvvvrqIeY7ZeodaOAl0n7L0dy7QWvfhlegMwwAdmO6C');
            if ($u && $ok) {
                clear_failures($keys);
                if (password_needs_rehash($u['hash'], PASSWORD_DEFAULT)) {
                    $all[$login]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
                    save_users($all);
                }
                log_in($login);
            } else {
                note_failure($keys);
                usleep(random_int(400000, 900000));
                $_SESSION['flash'] = 'Identifiant ou mot de passe incorrect.';
            }
        }
    }
    header('Location: ' . base_path(), true, 303);
    exit;
}

$user = $installed ? current_user() : null;
$csrf = csrf_token();

function auth_page(string $title, string $intro, string $form, string $flash): void
{
    ?><!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title><?= h($title) ?> · Carte et marges</title>
<link rel="stylesheet" href="assets/fonts.css"><link rel="stylesheet" href="assets/app.css"></head>
<body class="auth"><main class="authbox">
<h1>Carte et marges</h1><p class="sub"><?= $intro ?></p>
<?php if ($flash !== '') { ?><p class="flash" role="alert"><?= h($flash) ?></p><?php } ?>
<?= $form ?>
</main></body></html><?php
}

if (!$installed) {
    auth_page('Installation', 'Première connexion : créez le compte administrateur.', '
<form method="post" autocomplete="off">
<input type="hidden" name="csrf" value="' . h($csrf) . '"><input type="hidden" name="act" value="setup">
<label>Clé d\'installation (celle de config.php)<input type="password" name="key" required></label>
<label>Identifiant<input name="login" required pattern="[A-Za-z0-9._\-]{2,40}" autocomplete="username"></label>
<label>Mot de passe (' . MIN_PASSWORD . ' caractères minimum)<input type="password" name="password" required minlength="' . MIN_PASSWORD . '" autocomplete="new-password"></label>
<label>Confirmez le mot de passe<input type="password" name="password2" required minlength="' . MIN_PASSWORD . '" autocomplete="new-password"></label>
<button class="btn pri" type="submit">Créer le compte</button></form>', $flash);
    exit;
}

if (!$user) {
    auth_page('Connexion', 'Espace privé. Connectez-vous pour continuer.', '
<form method="post">
<input type="hidden" name="csrf" value="' . h($csrf) . '"><input type="hidden" name="act" value="login">
<label>Identifiant<input name="login" required autocomplete="username" autofocus></label>
<label>Mot de passe<input type="password" name="password" required autocomplete="current-password"></label>
<button class="btn pri" type="submit">Se connecter</button></form>', $flash);
    exit;
}
$v = (string) @filemtime(__DIR__ . '/assets/app.js');
?><!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="csrf" content="<?= h($csrf) ?>">
<title>Carte et marges</title>
<link rel="stylesheet" href="assets/fonts.css"><link rel="stylesheet" href="assets/app.css?v=<?= h($v) ?>"></head>
<body>
<div class="band"><div class="wrap">
  <div class="top">
    <div>
      <h1 id="title">Carte et marges</h1>
      <div class="sub">Coûts matière, charges et rentabilité de chaque plat, jusqu'à la carte imprimée.</div>
    </div>
    <div class="row">
      <span class="status" id="status">Chargement…</span>
      <button class="btn ghost" id="undo" disabled>Annuler</button>
      <form method="post" class="row"><input type="hidden" name="csrf" value="<?= h($csrf) ?>"><input type="hidden" name="act" value="logout">
        <span class="note"><?= h($user['login']) ?></span><button class="btn ghost" type="submit">Déconnexion</button></form>
    </div>
  </div>
  <div id="banner"></div>
  <div class="kpis" id="kpis"></div>
  <div class="tabs" role="tablist" id="tabs"></div>
</div></div>
<div class="band" style="padding-top:0"><div class="wrap" id="view"><div class="empty">Chargement de vos données…</div></div></div>
<script src="assets/qrcode.min.js"></script>
<script src="assets/app.js?v=<?= h($v) ?>"></script>
</body></html>
