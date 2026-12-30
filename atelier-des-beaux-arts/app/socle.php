<?php
declare(strict_types=1);

date_default_timezone_set('Europe/Paris');
mb_internal_encoding('UTF-8');
ini_set('display_errors', '0');
ini_set('log_errors', '1');

const DONNEES = __DIR__ . '/donnees';

require __DIR__ . '/association.php';
require __DIR__ . '/helloasso.php';

function config(string $cle): mixed
{
    static $c = null;
    if ($c === null) {
        $f = __DIR__ . '/config.php';
        $c = (is_file($f) ? require $f : []) + (require __DIR__ . '/config.exemple.php');
    }
    return $c[$cle] ?? null;
}

/** Échappe un texte pour le HTML. */
function e(mixed $v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/* ---------- Base de données ---------- */

function bdd(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO(
        'mysql:host=' . config('bdd_hote') . ';dbname=' . config('bdd_nom') . ';charset=utf8mb4',
        (string) config('bdd_utilisateur'),
        (string) config('bdd_mot_de_passe'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 5]
    );
    creer_tables($pdo);
    return $pdo;
}

/** Crée les tables au premier accès ; le témoin évite de refaire l'opération à chaque page. */
function creer_tables(PDO $pdo): void
{
    $temoin = DONNEES . '/tables-v2';
    if (is_file($temoin)) return;
    $fin = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $pdo->exec("CREATE TABLE IF NOT EXISTS ada_adhesions (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, creee_le DATETIME NOT NULL,
        saison SMALLINT UNSIGNED NOT NULL, formule VARCHAR(20) NOT NULL, montant INT UNSIGNED NOT NULL,
        profil VARCHAR(20) NOT NULL, structure VARCHAR(160) NOT NULL DEFAULT '',
        prenom VARCHAR(80) NOT NULL, nom VARCHAR(80) NOT NULL, email VARCHAR(190) NOT NULL,
        telephone VARCHAR(40) NOT NULL DEFAULT '', code_postal VARCHAR(12) NOT NULL DEFAULT '', ville VARCHAR(100) NOT NULL DEFAULT '',
        moins_16 TINYINT(1) NOT NULL DEFAULT 0, representant VARCHAR(160) NOT NULL DEFAULT '',
        reglement VARCHAR(20) NOT NULL, message TEXT NOT NULL, statut VARCHAR(20) NOT NULL DEFAULT 'a_traiter',
        nom_artiste VARCHAR(120) NOT NULL DEFAULT '', disciplines VARCHAR(400) NOT NULL DEFAULT '', bio TEXT NOT NULL,
        site VARCHAR(255) NOT NULL DEFAULT '', instagram VARCHAR(60) NOT NULL DEFAULT '',
        image VARCHAR(80) NOT NULL DEFAULT '', image_legende VARCHAR(200) NOT NULL DEFAULT '',
        annuaire TINYINT(1) NOT NULL DEFAULT 0, publie TINYINT(1) NOT NULL DEFAULT 0, slug VARCHAR(140) NULL UNIQUE,
        KEY suivi (saison, statut), KEY vitrine (publie))" . $fin);
    $pdo->exec("CREATE TABLE IF NOT EXISTS ada_evenements (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, type VARCHAR(20) NOT NULL, titre VARCHAR(160) NOT NULL,
        debut DATE NOT NULL, fin DATE NULL, horaire VARCHAR(80) NOT NULL DEFAULT '', lieu VARCHAR(200) NOT NULL DEFAULT '',
        description TEXT NOT NULL, lien VARCHAR(255) NOT NULL DEFAULT '', publie TINYINT(1) NOT NULL DEFAULT 1, KEY dates (publie, debut))" . $fin);
    $pdo->exec("CREATE TABLE IF NOT EXISTS ada_messages (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, recu_le DATETIME NOT NULL, nom VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL,
        sujet VARCHAR(60) NOT NULL, message TEXT NOT NULL, traite TINYINT(1) NOT NULL DEFAULT 0)" . $fin);
    $pdo->exec("CREATE TABLE IF NOT EXISTS ada_limites (
        cle CHAR(64) NOT NULL, instant INT UNSIGNED NOT NULL, KEY recherche (cle, instant))" . $fin);
    $pdo->exec("CREATE TABLE IF NOT EXISTS ada_paiements (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, adhesion_id INT UNSIGNED NOT NULL, intention BIGINT UNSIGNED NOT NULL,
        reference CHAR(32) NOT NULL UNIQUE, montant INT UNSIGNED NOT NULL, etat VARCHAR(20) NOT NULL DEFAULT 'en_cours',
        commande BIGINT UNSIGNED NULL, cree_le DATETIME NOT NULL, verifie_le DATETIME NULL, KEY adhesion (adhesion_id), KEY suivi (etat, verifie_le))" . $fin);
    // Clé secrète de la page de paiement de chaque adhésion
    if (!$pdo->query("SHOW COLUMNS FROM ada_adhesions LIKE 'cle'")->fetch()) {
        $pdo->exec('ALTER TABLE ada_adhesions ADD cle CHAR(32) NULL UNIQUE');
    }
    @touch($temoin);
}

function requete(string $sql, array $p = []): PDOStatement
{
    $s = bdd()->prepare($sql);
    $s->execute($p);
    return $s;
}

/** Lecture pour les pages publiques : une panne de base ne doit pas faire tomber le site. */
function lire(string $sql, array $p = []): array
{
    try {
        return requete($sql, $p)->fetchAll();
    } catch (PDOException $x) {
        error_log('Base de données : ' . $x->getMessage());
        return [];
    }
}

/* ---------- Protection ---------- */

function cle_limite(string $action): string
{
    return hash('sha256', $action . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . config('bdd_mot_de_passe'));
}

function trop_de_tentatives(string $action, int $max, int $secondes): bool
{
    requete('DELETE FROM ada_limites WHERE instant < ?', [time() - 86400]);
    return (int) requete('SELECT COUNT(*) FROM ada_limites WHERE cle = ? AND instant > ?', [cle_limite($action), time() - $secondes])->fetchColumn() >= $max;
}

function noter_tentative(string $action): void
{
    requete('INSERT INTO ada_limites (cle, instant) VALUES (?, ?)', [cle_limite($action), time()]);
}

function session_admin(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('ada_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/admin', 'secure' => est_https(), 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
}

function empreinte_admin(): string
{
    return hash('sha256', 'admin|' . config('admin_mot_de_passe'));
}

function est_admin(): bool
{
    session_admin();
    return hash_equals(empreinte_admin(), (string) ($_SESSION['admin'] ?? ''));
}

function jeton(): string
{
    session_admin();
    return $_SESSION['jeton'] ??= bin2hex(random_bytes(24));
}

function est_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

/* ---------- Saisie ---------- */

function champ(string $nom, int $max = 200): string
{
    $v = $_POST[$nom] ?? '';
    if (!is_string($v)) return '';
    $v = str_replace(["\r\n", "\r"], "\n", mb_scrub($v));
    return mb_substr(trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $v)), 0, $max);
}

/** Champ sur une seule ligne. */
function ligne(string $nom, int $max = 200): string
{
    return trim(preg_replace('/\s+/u', ' ', champ($nom, $max)));
}

function adresse_web(string $u): string
{
    if ($u === '') return '';
    if (!preg_match('~^https?://~i', $u)) $u = 'https://' . $u;
    return filter_var($u, FILTER_VALIDATE_URL) && str_contains((string) parse_url($u, PHP_URL_HOST), '.') ? $u : '';
}

function slug(string $t): string
{
    $t = strtr(mb_strtolower($t), ['à'=>'a','â'=>'a','ä'=>'a','á'=>'a','ã'=>'a','å'=>'a','ç'=>'c','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','í'=>'i','î'=>'i','ï'=>'i','ì'=>'i','ñ'=>'n','ó'=>'o','ô'=>'o','ö'=>'o','ò'=>'o','õ'=>'o','ú'=>'u','ù'=>'u','û'=>'u','ü'=>'u','ÿ'=>'y','œ'=>'oe','æ'=>'ae']);
    return trim(substr(trim(preg_replace('/[^a-z0-9]+/', '-', $t), '-'), 0, 100), '-') ?: 'artiste';
}

/* ---------- Images ---------- */

/** Contrôle l'image envoyée, la redimensionne et la réenregistre en JPEG (sans métadonnées). */
function recevoir_image(array $f, ?string &$erreur): string
{
    $code = $f['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($code === UPLOAD_ERR_NO_FILE) return '';
    if ($code !== UPLOAD_ERR_OK || $f['size'] > 15_000_000) {
        $erreur = "L'image n'a pas pu être reçue. Choisissez un fichier de moins de 15 Mo.";
        return '';
    }
    $info = @getimagesize($f['tmp_name']);
    $lecteurs = [IMAGETYPE_JPEG => 'imagecreatefromjpeg', IMAGETYPE_PNG => 'imagecreatefrompng', IMAGETYPE_WEBP => 'imagecreatefromwebp'];
    if (!$info || !isset($lecteurs[$info[2]]) || $info[0] * $info[1] > 50_000_000) {
        $erreur = 'Format non reconnu. Envoyez une image JPEG, PNG ou WebP de 50 mégapixels au plus.';
        return '';
    }
    ini_set('memory_limit', '512M');
    $src = @$lecteurs[$info[2]]($f['tmp_name']);
    if (!$src) {
        $erreur = "L'image semble abîmée. Essayez avec un autre fichier.";
        return '';
    }
    $sens = $info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data') ? (@exif_read_data($f['tmp_name'])['Orientation'] ?? 1) : 1;
    $angle = [3 => 180, 6 => -90, 8 => 90][$sens] ?? 0;
    [$l, $h] = [imagesx($src), imagesy($src)];
    $r = min(1, 1600 / max($l, $h));
    [$nl, $nh] = [max(1, (int) round($l * $r)), max(1, (int) round($h * $r))];
    $img = imagecreatetruecolor($nl, $nh);
    imagefill($img, 0, 0, imagecolorallocate($img, 255, 255, 255));
    imagecopyresampled($img, $src, 0, 0, 0, 0, $nl, $nh, $l, $h);
    if ($angle) $img = imagerotate($img, $angle, 0);
    $nom = bin2hex(random_bytes(12)) . '.jpg';
    if (!is_dir(DONNEES . '/images')) @mkdir(DONNEES . '/images', 0755, true);
    if (!@imagejpeg($img, DONNEES . '/images/' . $nom, 84)) {
        $erreur = "L'image n'a pas pu être enregistrée. Vous pouvez envoyer votre demande sans image.";
        return '';
    }
    return $nom;
}

function servir_image(string $nom, bool $public): never
{
    $f = DONNEES . '/images/' . basename($nom);
    if ($nom === '' || !is_file($f)) erreur_404();
    header('Content-Type: image/jpeg');
    header('Content-Length: ' . filesize($f));
    header('Cache-Control: ' . ($public ? 'public, max-age=3600' : 'private, no-store'));
    readfile($f);
    exit;
}

function supprimer_image(string $nom): void
{
    if ($nom !== '') @unlink(DONNEES . '/images/' . basename($nom));
}

/* ---------- E-mails ---------- */

function envoyer_mail(string $a, string $sujet, string $corps, string $repondre = ''): bool
{
    $de = (string) config('email_expediteur');
    $entetes = [
        'From' => mb_encode_mimeheader(ASSO_NOM, 'UTF-8') . " <$de>",
        'Reply-To' => $repondre ?: (string) config('email_association'),
        'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8', 'Content-Transfer-Encoding' => 'base64',
    ];
    $ok = @mail($a, mb_encode_mimeheader($sujet, 'UTF-8'), chunk_split(base64_encode($corps)), $entetes, '-f' . $de);
    if (!$ok) error_log('E-mail non envoyé');
    return $ok;
}

/* ---------- Affichage ---------- */

function vue(string $nom, array $v = []): string
{
    extract($v, EXTR_SKIP);
    ob_start();
    require __DIR__ . "/vues/$nom.php";
    return ob_get_clean();
}

/** Apostrophes courbes et espaces insécables, dans le texte seulement (jamais dans les balises). */
function typographie(string $html): string
{
    return preg_replace_callback('/>[^<]+/u', fn($m) => preg_replace(
        ["/(?<=\\pL)(?:'|&#039;)(?=[\\pL\\d])/u", '/ (?=[:;?!»€])/u', '/(?<=«) /u'], ['’', "\u{00A0}", "\u{00A0}"], $m[0]), $html) ?? $html;
}

function page(string $nom, array $v = [], int $code = 200): never
{
    http_response_code($code);
    $contenu = vue($nom, $v);
    echo typographie(vue('gabarit', $v + ['contenu' => $contenu, 'titre' => '', 'description' => '', 'indexer' => $code === 200, 'actif' => '']));
    exit;
}

function erreur_404(): never
{
    page('introuvable', ['titre' => 'Page introuvable'], 404);
}

function rediriger(string $u, int $code = 303): never
{
    header('Location: ' . $u, true, $code);
    exit;
}

function date_fr(string $d, bool $annee = true): string
{
    static $mois = ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    $t = new DateTimeImmutable($d);
    $j = (int) $t->format('j');
    return ($j === 1 ? '1er' : $j) . ' ' . $mois[(int) $t->format('n')] . ($annee ? ' ' . $t->format('Y') : '');
}

function dates_evenement(array $ev): string
{
    if ($ev['type'] === 'appel') return "Jusqu'au " . date_fr($ev['fin'] ?: $ev['debut']);
    if (!$ev['fin'] || $ev['fin'] === $ev['debut']) return date_fr($ev['debut']);
    $meme = substr($ev['debut'], 0, 4) === substr($ev['fin'], 0, 4);
    return 'Du ' . date_fr($ev['debut'], !$meme) . ' au ' . date_fr($ev['fin']);
}

function paragraphes(string $t): string
{
    return implode('', array_map(fn($p) => '<p>' . nl2br(e(trim($p))) . '</p>', preg_split('/\n{2,}/', trim($t))));
}

function euros(int $n): string
{
    return number_format($n, 0, ',', "\u{202F}") . "\u{00A0}€";
}
