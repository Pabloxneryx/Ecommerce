<?php
declare(strict_types=1);

const REMINDERS = [
    'j30' => ['Votre cotisation se termine bientôt', 'Votre cotisation à %s se termine le %s. Renouvelez-la pour garder votre site en ligne.'],
    'j7' => ['Plus que quelques jours pour renouveler', 'Votre cotisation à %s se termine le %s.'],
    'retard' => ['Votre cotisation est terminée', 'Votre cotisation à %s a pris fin le %s. Votre site reste en ligne %d jours après cette date, le temps de renouveler.'],
    'dernier' => ['Votre site va être masqué', 'Votre cotisation à %s a pris fin le %s. Sans renouvellement, votre site sera masqué au public dans les prochains jours. Rien ne sera effacé.'],
];
/** Étape de relance pour un nombre de jours restants, selon le délai réglé. */
function reminder_kind(int $days): ?string {
    $grace = (int) setting('delai');
    if ($days >= 8 && $days <= 30) return 'j30';
    if ($days >= 0 && $days <= 7) return 'j7';
    if ($days < 0 && $days >= -$grace) return $days < -max(0, $grace - 7) ? 'dernier' : 'retard';
    return null;
}
function send_reminder(array $m, string $kind): void {
    [$subject, $text] = REMINDERS[$kind];
    $link = setting('lien_association') ? "\n\nPour renouveler : " . setting('lien_association') : '';
    queue_mail('relance', $m['email'], $subject, "Bonjour {$m['name']},\n\n" . sprintf($text, asso(), day($m['paid_until']), (int) setting('delai')) . "$link\n\nSi vous venez de renouveler, ignorez ce message.\n\n" . asso(true));
}
/** Relances automatiques : chaque étape part une seule fois par échéance. */
function auto_reminders(): int {
    if (setting('relances') !== '1' || !can_mail()) return 0;
    $n = 0;
    foreach (rows('SELECT id, name, email, paid_until, DATEDIFF(paid_until, CURDATE()) AS days FROM members WHERE paid_until BETWEEN CURDATE() - INTERVAL ? DAY AND CURDATE() + INTERVAL 30 DAY ORDER BY paid_until', [(int) setting('delai')]) as $m) {
        $kind = reminder_kind((int) $m['days']);
        if (!$kind || run('INSERT IGNORE INTO reminders (member_id, paid_until, kind) VALUES (?, ?, ?)', [$m['id'], $m['paid_until'], $kind])->rowCount() !== 1) continue;
        send_reminder($m, $kind);
        $n++;
    }
    return $n;
}
function invite(array $m): void {
    queue_mail('invitation', $m['email'], "Votre site d'artiste sur " . setting('nom'), "Bonjour {$m['name']},\n\nVotre cotisation à " . asso() . " vous donne droit à un site pour présenter vos œuvres. Créez-le avec ce lien personnel :\n" . url('/inscription?code=' . $m['code']) . "\n\nÀ bientôt,\n" . asso(true));
    run('UPDATE members SET invited_at = NOW() WHERE id = ?', [$m['id']]);
}

// Sauvegardes de la base -------------------------------------------------------------------------------------------
function backup_dir(): string { return ROOT . '/data/sauvegardes'; }
function backups(): array {
    $f = glob(backup_dir() . '/*.sql.gz') ?: [];
    rsort($f);
    return $f;
}
/** Copie complète de la base, compressée, lisible par phpMyAdmin. */
function backup(): string {
    @set_time_limit(600);
    if (!is_dir(backup_dir())) mkdir(backup_dir(), 0700, true);
    $name = date('Y-m-d-His') . '-' . bin2hex(random_bytes(4)) . '.sql.gz'; // Un nom qu'on ne peut pas deviner.
    $tmp = backup_dir() . "/$name.tmp";
    $z = gzopen($tmp, 'wb6');
    if (!$z) throw new RuntimeException('Sauvegarde impossible : dossier non accessible en écriture.');
    gzwrite($z, '-- ' . setting('nom') . ', ' . date('Y-m-d H:i') . "\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n");
    // Une seule photographie de la base, même si quelqu'un écrit pendant ce temps.
    db()->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');
    try {
        foreach (array_map(fn($r) => (string) reset($r), rows('SHOW TABLES')) as $t) {
            if (!preg_match('~^[a-z_]+$~D', $t)) continue;
            $create = array_values(row("SHOW CREATE TABLE `$t`"))[1];
            gzwrite($z, "\nDROP TABLE IF EXISTS `$t`;\n$create;\n");
            if (in_array($t, ['sessions', 'password_resets', 'rate_limits', 'devices'], true)) continue; // Inutiles après une restauration.
            $cols = array_column(rows("SHOW COLUMNS FROM `$t`"), 'Field');
            $lot = [];
            $out = function () use (&$lot, $z, $t, $cols) { if ($lot) gzwrite($z, "INSERT INTO `$t` (`" . implode('`, `', $cols) . "`) VALUES\n" . implode(",\n", $lot) . ";\n"); $lot = []; };
            $s = run("SELECT * FROM `$t`");
            while ($r = $s->fetch(PDO::FETCH_NUM)) { $lot[] = '(' . implode(', ', array_map(fn($v) => $v === null ? 'NULL' : db()->quote((string) $v), $r)) . ')'; if (count($lot) >= 200) $out(); }
            $out();
        }
    } finally { db()->exec('COMMIT'); }
    gzwrite($z, "SET FOREIGN_KEY_CHECKS = 1;\n");
    gzclose($z);
    rename($tmp, backup_dir() . "/$name");
    @chmod(backup_dir() . "/$name", 0600);
    foreach (array_slice(backups(), 14) as $old) @unlink($old);
    foreach (backups() as $old) if (filemtime($old) < strtotime('-30 days')) @unlink($old);
    set_setting('derniere_sauvegarde', date('Y-m-d H:i:s'));
    return $name;
}

/** Ménage quotidien : tout ce qui n'a plus de raison d'être gardé. */
function clean_up(): void {
    run('DELETE FROM rate_limits WHERE reset_at < NOW()');
    run('DELETE FROM sessions WHERE expires_at < NOW()');
    run('DELETE FROM password_resets WHERE expires_at < NOW()');
    run('DELETE FROM devices WHERE last_at < NOW() - INTERVAL 400 DAY');
    run('DELETE FROM followers WHERE confirmed = 0 AND created_at < NOW() - INTERVAL 7 DAY');
    run('DELETE FROM audit WHERE at < NOW() - INTERVAL 12 MONTH');
    run('DELETE FROM reports WHERE closed_at < NOW() - INTERVAL 12 MONTH');
    run("UPDATE mails SET body = '' WHERE status = 'envoyé' AND sent_at < NOW() - INTERVAL 30 DAY AND body <> ''");
    run("DELETE FROM mails WHERE created_at < NOW() - INTERVAL 90 DAY");
    run('DELETE FROM views WHERE day < CURDATE() - INTERVAL 25 MONTH');
    drop_images('i.artwork_id IS NULL AND i.post_id IS NULL AND i.created_at < NOW() - INTERVAL 2 DAY AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.portrait_id = i.id)', []);
    // Images de pages qui ne servent plus dans aucune page ni version gardée.
    if (pages_ready()) foreach (rows("SELECT id FROM site_images i WHERE created_at < NOW() - INTERVAL 2 DAY AND NOT EXISTS (SELECT 1 FROM pages p WHERE INSTR(p.blocks, i.id)) AND NOT EXISTS (SELECT 1 FROM page_versions v WHERE INSTR(v.blocks, i.id))") as $i) {
        run('DELETE FROM site_images WHERE id = ?', [$i['id']]);
        foreach (['l', 'm'] as $s) @unlink(image_file($i['id'], $s));
    }
    foreach (glob(ROOT . '/data/cache/*') ?: [] as $f) if (filemtime($f) < time() - 86400) @unlink($f);
    foreach (glob(ROOT . '/data/journaux/php-*.log') ?: [] as $f) if (filemtime($f) < strtotime('-6 months')) @unlink($f);
}
/** Lancé chaque heure par OVH. Les tâches quotidiennes se font au premier passage du matin. */
function cron(): array {
    // Un verrou de la base : deux passages ne se chevauchent jamais.
    if ((int) val("SELECT GET_LOCK(CONCAT(DATABASE(), '.cimaise'), 0)") !== 1) return ['déjà en cours'];
    $done = [];
    set_setting('dernier_passage', date('Y-m-d H:i:s'));
    if (setting('dernier_menage') !== date('Y-m-d') && (int) date('G') >= 5) {
        set_setting('dernier_menage', date('Y-m-d'));
        foreach (['ménage' => 'clean_up', 'relances' => 'auto_reminders', 'sauvegarde' => 'backup'] as $k => $f) {
            try { $r = $f(); $done[] = $k . ($r !== null ? " : $r" : ''); }
            catch (Throwable $e) { $done[] = "$k : ÉCHEC, " . $e->getMessage(); error_log("Tâche $k : $e"); audit('tache-en-echec', $k, $e->getMessage()); }
        }
    }
    $done[] = 'e-mails : ' . flush_mails(200);
    val("SELECT RELEASE_LOCK(CONCAT(DATABASE(), '.cimaise'))");
    return $done;
}

/** Contrôles de santé affichés dans l'administration : [état, titre, explication]. */
function health(): array {
    $c = [];
    $add = function (string $s, string $t, string $d = '') use (&$c) { $c[] = [$s, $t, $d]; };
    $add(is_https() ? 'ok' : 'mal', 'Connexion HTTPS', is_https() ? 'Les échanges sont chiffrés.' : "Activez le certificat SSL dans l'espace client OVH, puis vérifiez que l'adresse du site commence par https.");
    $add(PHP_VERSION_ID >= 80300 ? 'ok' : 'attention', 'PHP ' . PHP_VERSION, PHP_VERSION_ID >= 80300 ? '' : 'Choisissez une version plus récente dans OVH : celle-ci ne reçoit bientôt plus de correctifs.');
    $missing = array_filter(['gd', 'sodium', 'mbstring', 'openssl', 'zip', 'zlib', 'fileinfo'], fn($x) => !extension_loaded($x));
    $add($missing ? 'mal' : 'ok', 'Extensions PHP', $missing ? 'Manquantes : ' . implode(', ', $missing) : 'Toutes présentes.');
    $add(pw_algo() === PASSWORD_BCRYPT ? 'attention' : 'ok', 'Protection des mots de passe', pw_algo() === PASSWORD_BCRYPT ? 'bcrypt, correct. Argon2id serait meilleur mais ce serveur ne le propose pas.' : 'Argon2id.');
    $w = array_filter(['data', 'data/images', 'data/sauvegardes', 'data/cache', 'data/journaux', 'data/certificats'], fn($d) => !is_writable(ROOT . "/$d"));
    $add($w ? 'mal' : 'ok', 'Dossiers de données', $w ? 'Non accessibles en écriture : ' . implode(', ', $w) : 'Accessibles en écriture.');
    $cfg = fileperms(ROOT . '/config/config.php') & 0777;
    $add($cfg & 0007 ? 'attention' : 'ok', 'Fichier de configuration', sprintf('Droits %o. ', $cfg) . ($cfg & 0007 ? 'Passez-le en 600 avec votre logiciel FTP.' : 'Lisible par le site seulement.'));
    $root = realpath((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''));
    $add($root && $root !== realpath(ROOT . '/public') ? 'mal' : 'ok', 'Dossier public', $root && $root !== realpath(ROOT . '/public') ? 'Le nom de domaine doit pointer sur le dossier « public », et non sur ' . basename($root) . '.' : 'Seul le dossier « public » est visible du web.');
    $last = setting('dernier_passage');
    $late = !$last || strtotime($last) < time() - 3 * 3600;
    $add($late ? 'mal' : 'ok', 'Tâche planifiée', $last ? 'Dernier passage le ' . stamp($last) . '.' . ($late ? ' Elle devrait passer chaque heure.' : '') : "Jamais lancée : relances, sauvegardes et envois groupés n'ont pas lieu.");
    $b = setting('derniere_sauvegarde');
    $add(!$b || strtotime($b) < time() - 2 * 86400 ? 'mal' : 'ok', 'Sauvegarde de la base', $b ? 'Dernière copie le ' . stamp($b) . '.' : 'Aucune copie pour le moment.');
    $add(can_mail() ? (setting('mail_mode') === 'fichier' ? 'attention' : 'ok') : 'mal', "Envoi d'e-mails", can_mail() ? ['php' => 'Par le serveur OVH.', 'smtp' => 'Par la boîte ' . setting('smtp_compte') . '.', 'fichier' => 'Mode essai : rien ne part vraiment.'][setting('mail_mode')] ?? '' : 'À régler dans Réglages : sans cela, ni invitation, ni mot de passe oublié.');
    $bad = (int) val("SELECT COUNT(*) FROM mails WHERE status = 'échec' AND created_at > NOW() - INTERVAL 7 DAY");
    if ($bad) $add('attention', "E-mails en échec", plural($bad, 'message') . ' sur sept jours.');
    $todo = array_filter(['legal_editeur', 'legal_adresse', 'legal_email', 'legal_directeur'], fn($k) => str_starts_with(setting($k), 'À compléter'));
    $add($todo ? 'mal' : 'ok', 'Mentions légales', $todo ? 'À compléter dans Réglages : elles sont obligatoires.' : 'Complétées.');
    if (setting('masquer_moteurs') === '1') $add('attention', 'Moteurs de recherche', 'Le site leur est caché. À changer dans Réglages le jour de l\'ouverture.');
    if (schema_version() < max(array_keys(migrations()))) $add('mal', 'Base de données', 'Une mise à jour est à appliquer dans Système.');
    $n = (int) val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND disabled = 0");
    if ($n < 2) $add('attention', 'Une seule personne administre', "Si elle perd ses accès, personne ne pourra la dépanner. Nommez-en une seconde dans Équipe.");
    return $c;
}
