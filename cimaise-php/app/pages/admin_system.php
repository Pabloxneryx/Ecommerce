<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

/** Vérifie qu'un sous-domaine arrive bien sur ce site, avec un certificat HTTPS valide. Renvoie '' ou l'explication du problème. */
function test_subdomain(string $slug): string {
    $c = curl_init('https://' . $slug . '.' . config('base') . '/.well-known/cimaise');
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS_STR => 'https', CURLOPT_USERAGENT => 'Cimaise', CURLOPT_PROXY => '']);
    $got = curl_exec($c); $err = curl_errno($c);
    if ($got === probe($slug)) return '';
    return match (true) {
        $err === CURLE_COULDNT_RESOLVE_HOST => "Ce nom n'existe pas encore. Déclarez-le chez OVH, puis patientez : cela peut prendre quelques heures.",
        in_array($err, [CURLE_SSL_PEER_CERTIFICATE, CURLE_SSL_CACERT, CURLE_SSL_CONNECT_ERROR, 60, 51], true) => "Le nom répond, mais sans certificat HTTPS valide. Cochez SSL dans le multisite OVH, puis « Régénérer le certificat SSL ».",
        $err === CURLE_OPERATION_TIMEDOUT || $err === CURLE_COULDNT_CONNECT => "Le nom existe mais ne répond pas. Réessayez dans une heure.",
        $err !== 0 => 'Le test a échoué : ' . curl_strerror($err) . '.',
        default => "Le nom répond, mais n'affiche pas ce site. Vérifiez que son dossier racine est le même que celui de " . bare(url()) . ' chez OVH.',
    };
}
function admin_addresses(): never {
    require_perm('adresses');
    if (!config('base')) admin('Adresses', function () { echo '<p class="lead">Chaque site a son adresse : ', h(bare(url('/leamartin'))), '.</p><p>Pour proposer aussi des adresses comme leamartin.exemple.fr, ajoutez le domaine à la ligne « base » du fichier config/config.php.</p>'; });
    if (doing('activer') || doing('desactiver')) {
        $s = row('SELECT user_id, slug, name FROM sites WHERE user_id = ?', [(int) $_POST['id']]);
        if ($s && doing('desactiver')) { run('UPDATE sites SET subdomain = 0 WHERE user_id = ?', [$s['user_id']]); audit('sous-domaine-desactive', $s['slug']); flash("{$s['name']} revient à l'adresse " . bare(url('/' . $s['slug'])) . '.'); }
        elseif ($s) {
            if ($why = test_subdomain($s['slug'])) flash("{$s['slug']}." . config('base') . " : $why", 'bad');
            else {
                run('UPDATE sites SET subdomain = 1 WHERE user_id = ?', [$s['user_id']]);
                audit('sous-domaine-active', $s['slug']);
                write_artist((int) $s['user_id'], 'Votre site a sa propre adresse', "Votre site s'ouvre maintenant à cette adresse :\nhttps://{$s['slug']}." . config('base') . "\n\nL'ancienne continue de fonctionner, y compris sur vos QR codes déjà imprimés.");
                flash("L'adresse {$s['slug']}." . config('base') . ' est en service.');
            }
        }
        redirect($_SERVER['REQUEST_URI']);
    }
    $where = '1 = 1'; $p = [];
    if (($q = get('q')) !== '') { $where = '(s.name LIKE ? OR s.slug LIKE ?)'; $p = [like($q), like($q)]; }
    if (get('etat') === 'actives') $where .= ' AND s.subdomain = 1';
    [$list, $total, $page, $size] = paged('SELECT s.*, ' . sql_active('s.user_id') . ' AS active', "FROM sites s WHERE $where", $p, 's.subdomain, s.name');
    admin('Adresses', function () use ($list, $total, $page, $size) {
        $root = basename(dirname(ROOT . '/public')) . '/public'; ?>
<p class="lead">Tous les sites ont une adresse comme <?= h(bare(url('/leamartin'))) ?>. Vous pouvez y ajouter une adresse personnelle, comme leamartin.<?= h(config('base')) ?>, une par une.</p>
<details class="box"><summary>Déclarer une adresse chez OVH</summary><ol class="howto">
<li>Dans l'espace client OVH, ouvrez Web Cloud, Hébergements, votre hébergement, puis l'onglet Multisite.</li>
<li>Choisissez « Ajouter un domaine ou sous-domaine », puis <?= h(config('base')) ?>.</li>
<li>Saisissez l'adresse de l'artiste comme sous-domaine, et le même dossier racine que <?= h(bare(url())) ?> (sans doute <code><?= h($root) ?></code>).</li>
<li>Cochez SSL, puis validez. Demandez ensuite « Régénérer le certificat SSL » dans l'onglet Informations générales.</li>
<li>Une fois le nom en service, revenez ici et choisissez « Tester et activer ». Rien ne change pour le public avant un test réussi.</li></ol></details><?php
        if ($moved = moved_subdomains()) echo '<p class="notice bad">Adresse changée, sous-domaine à refaire : ', h(implode(', ', array_map(fn($x) => "{$x['name']} ({$x['slug']})", $moved))), '. Gardez l\'ancien nom chez OVH : il renvoie vers le nouveau.</p>';
        search_bar('Artiste ou adresse', ['' => 'Tous les sites', 'actives' => 'Adresse personnelle active']);
        if (!$list) { echo '<p class="empty">Aucun site ne correspond.</p>'; return; }
        echo '<div class="table"><table><thead><tr><th>Artiste</th><th>Adresse actuelle</th><th></th></tr></thead><tbody>';
        foreach ($list as $s) echo '<tr><td><a href="/admin/sites/', $s['user_id'], '">', h($s['name']), '</a></td><td>', h(bare(site_url($s))), '</td><td>', $s['subdomain'] ? action('desactiver', 'Désactiver', ['id' => $s['user_id']], "Revenir à l'adresse simple pour {$s['name']} ?") : action('activer', 'Tester et activer', ['id' => $s['user_id']]), '</td></tr>';
        echo '</tbody></table></div>';
        pager($total, $page, $size);
    });
}

function admin_mails(): never {
    $u = require_perm('emails');
    if (doing('essai')) {
        if (!can_mail()) flash("Réglez d'abord l'envoi dans Réglages.", 'bad');
        elseif (!allow("essai:{$u['id']}", 5, 60)) flash('Trop d\'essais. Réessayez dans une heure.', 'bad');
        else {
            $id = queue_mail('essai', $u['email'], 'Essai depuis ' . setting('nom'), "Bonjour,\n\nCe message confirme que l'envoi d'e-mails fonctionne.\n\nVérifiez qu'il n'est pas arrivé dans les indésirables.");
            deliver($id) ? flash("Message envoyé à {$u['email']}. Vérifiez aussi les indésirables.") : flash('Échec : ' . val('SELECT error FROM mails WHERE id = ?', [$id]), 'bad');
        }
        redirect('/admin/emails');
    }
    if (doing('renvoyer')) { run("UPDATE mails SET status = 'attente', attempts = 0 WHERE status = 'échec' AND id = ?", [(int) $_POST['id']]); deliver((int) $_POST['id']) ? flash('Message envoyé.') : flash('Nouvel échec : ' . val('SELECT error FROM mails WHERE id = ?', [(int) $_POST['id']]), 'bad'); redirect('/admin/emails'); }
    if (doing('annuler')) { run("DELETE FROM mails WHERE status IN ('attente', 'échec') AND id = ?", [(int) $_POST['id']]); audit('email-annule', '#' . (int) $_POST['id']); redirect('/admin/emails'); }
    $where = '1 = 1'; $p = [];
    if (($q = get('q')) !== '') { $where = '(recipient LIKE ? OR subject LIKE ?)'; $p = [like($q), like($q)]; }
    if (in_array(get('etat'), ['attente', 'envoyé', 'échec'], true)) { $where .= ' AND status = ?'; $p[] = get('etat'); }
    [$list, $total, $page, $size] = paged('SELECT id, kind, recipient, subject, status, attempts, error, created_at, sent_at', "FROM mails WHERE $where", $p, 'id DESC');
    admin('E-mails', function () use ($list, $total, $page, $size) {
        $wait = (int) val("SELECT COUNT(*) FROM mails WHERE status = 'attente'");
        echo '<p class="lead">', $wait ? plural($wait, 'message') . ' en attente. La file se vide chaque heure, ' . h(setting('mail_par_heure')) . ' messages au plus.' : 'Aucun message en attente.', '</p>';
        search_bar('Destinataire ou objet', ['' => 'Tous', 'attente' => 'En attente', 'envoyé' => 'Envoyés', 'échec' => 'En échec']);
        if (!$list) { echo '<p class="empty">Aucun message ne correspond.</p>'; return; }
        echo '<div class="table"><table><thead><tr><th>Destinataire</th><th>Objet</th><th>État</th><th>Date</th><th></th></tr></thead><tbody>';
        foreach ($list as $m) echo '<tr><td>', h($m['recipient']), '</td><td>', h($m['subject']), $m['error'] ? '<small class="err">' . h($m['error']) . '</small>' : '', '</td><td>', tag(ucfirst($m['status'] === 'attente' ? 'en attente' : $m['status']), $m['status'] === 'envoyé' ? 'good' : ($m['status'] === 'échec' ? 'bad' : 'warn')), '</td><td>', h(stamp($m['sent_at'] ?? $m['created_at'])), '</td><td>', $m['status'] === 'échec' ? action('renvoyer', 'Réessayer', ['id' => $m['id']]) : '', in_array($m['status'], ['attente', 'échec'], true) ? action('annuler', 'Retirer', ['id' => $m['id']], 'Ne pas envoyer ce message ?', 'link danger') : '', '</td></tr>';
        echo '</tbody></table></div>';
        pager($total, $page, $size);
    }, '<a class="btn ghost small" href="/admin/emails/textes">Modifier les textes</a>' . action('essai', "M'envoyer un essai", [], '', 'btn ghost small'));
}

function admin_team(): never {
    $me = require_perm('equipe', method() === 'POST');
    $roles = array_map(fn($r) => $r[0], array_diff_key(ROLES, ['artiste' => 1]));
    $f = new Form('inviter');
    if ($f->posted()) {
        $name = $f->text('name', 120, 'Indiquez un nom.'); $email = $f->email(); $role = $f->choice('role', $roles, 'Choisissez un rôle.');
        if ($f->valid() && !can_mail()) $f->fail("Réglez d'abord l'envoi d'e-mails : l'invitation part par ce moyen.");
        $old = $f->valid() ? row('SELECT id, role FROM users WHERE email = ?', [$email]) : null;
        if ($old && $old['role'] !== 'artiste') $f->fail("Cette personne fait déjà partie de l'équipe.", 'email');
        if ($f->valid()) {
            $uid = tx(function () use ($old, $name, $email, $role) {
                if (!$old) { run('INSERT INTO users (email, name, role) VALUES (?, ?, ?)', [$email, $name, $role]); return last_id(); }
                // L'ancien mot de passe ne suffit plus pour ce niveau d'accès : la personne en choisit un nouveau, plus long.
                run("UPDATE users SET role = ?, password_hash = '', name = IF(name = '', ?, name) WHERE id = ?", [$role, $name, $old['id']]);
                kill_sessions((int) $old['id']);
                return (int) $old['id'];
            });
            audit('equipe-ajout', $email, $roles[$role]);
            send_mail('compte', $email, "Rejoindre l'équipe de " . setting('nom'), "Bonjour $name,\n\nVous faites maintenant partie de l'équipe de " . setting('nom') . ", avec le rôle « {$roles[$role]} ».\n\nChoisissez votre mot de passe avec ce lien, valable trois jours :\n" . reset_link($uid, 72) . "\n\nUne application d'authentification sur votre téléphone vous sera ensuite demandée.");
            flash("Invitation envoyée à $email.");
            redirect('/admin/equipe');
        }
    }
    foreach (['role', 'bloquer', 'relancer', 'retirer-double', 'sortir-equipe'] as $do) if (doing($do)) {
        $x = row("SELECT * FROM users WHERE id = ? AND role <> 'artiste'", [(int) $_POST['id']]);
        if (!$x) redirect('/admin/equipe');
        $uid = (int) $x['id'];
        if ($uid === (int) $me['id'] && $do !== 'relancer') { flash('Demandez à une autre personne de modifier votre propre accès.', 'bad'); redirect('/admin/equipe'); }
        if ($do === 'role' && isset($roles[$_POST['role'] ?? ''])) { run('UPDATE users SET role = ? WHERE id = ?', [$_POST['role'], $uid]); kill_sessions($uid); audit('equipe-role', $x['email'], $roles[$x['role']] . ' devient ' . $roles[$_POST['role']]); flash('Rôle changé.'); }
        if ($do === 'bloquer') { run('UPDATE users SET disabled = 1 - disabled WHERE id = ?', [$uid]); kill_sessions($uid); audit($x['disabled'] ? 'compte-debloque' : 'compte-bloque', $x['email']); }
        if ($do === 'relancer' && !$x['password_hash']) { send_mail('compte', $x['email'], "Rejoindre l'équipe de " . setting('nom'), "Bonjour {$x['name']},\n\nVoici un nouveau lien pour choisir votre mot de passe, valable trois jours :\n" . reset_link($uid, 72)); audit('equipe-relance', $x['email']); flash('Nouveau lien envoyé.'); }
        if ($do === 'retirer-double') { run("UPDATE users SET totp_on = 0, totp_secret = '', totp_step = 0 WHERE id = ?", [$uid]); run('DELETE FROM recovery_codes WHERE user_id = ?', [$uid]); kill_sessions($uid); audit('double-authentification', $x['email'], "Retirée par l'administration"); send_mail('securite', $x['email'], 'Double authentification retirée', "Bonjour,\n\nLa double authentification de votre compte a été retirée par une personne de l'équipe. Elle vous sera redemandée à la prochaine connexion.\n\nSi vous n'avez rien demandé, prévenez tout de suite l'association."); flash('Elle sera à remettre en place à la prochaine connexion.'); }
        if ($do === 'sortir-equipe') {
            kill_sessions($uid);
            if (val('SELECT 1 FROM sites WHERE user_id = ?', [$uid])) run("UPDATE users SET role = 'artiste' WHERE id = ?", [$uid]);
            else run('DELETE FROM users WHERE id = ?', [$uid]);
            audit('equipe-depart', $x['email']);
            flash("{$x['email']} n'a plus accès à l'administration.");
        }
        redirect('/admin/equipe');
    }
    admin('Équipe', function () use ($f, $roles, $me) {
        $list = rows("SELECT u.*, (SELECT COUNT(*) FROM sites s WHERE s.user_id = u.id) AS site FROM users u WHERE u.role <> 'artiste' ORDER BY FIELD(u.role, 'admin', 'gestionnaire', 'moderateur'), u.email");
        echo '<ul class="rows team">';
        foreach ($list as $x) {
            $mine = (int) $x['id'] === (int) $me['id'];
            echo '<li><div class="grow"><strong>', h($x['name'] ?: $x['email']), '</strong> ', $mine ? tag('vous') : '', $x['disabled'] ? tag('Bloqué', 'bad') : '', '<p>', h($x['email']), '</p><small>', $x['password_hash'] === '' ? 'Invitation envoyée, mot de passe pas encore choisi' : 'Dernière connexion : ' . h(stamp($x['last_login_at'])) . ($x['totp_on'] ? '' : ', double authentification à mettre en place'), '</small></div>';
            if ($mine) echo '<span>', h($roles[$x['role']]), '</span>';
            else {
                echo '<form method="post" class="act">', csrf(), '<input type="hidden" name="do" value="role"><input type="hidden" name="id" value="', $x['id'], '"><label class="sr-only" for="role-', $x['id'], '">Rôle de ', h($x['name']), '</label><select id="role-', $x['id'], '" name="role">';
                foreach ($roles as $k => $l) echo '<option value="', $k, '"', $k === $x['role'] ? ' selected' : '', '>', h($l), '</option>';
                echo '</select><button class="link">Changer</button></form><div class="acts">', $x['password_hash'] === '' ? action('relancer', 'Renvoyer le lien', ['id' => $x['id']]) : '', $x['totp_on'] ? action('retirer-double', 'Retirer la double authentification', ['id' => $x['id']], "À faire seulement si vous avez vérifié l'identité de la personne. Continuer ?") : '', action('bloquer', $x['disabled'] ? 'Débloquer' : 'Bloquer', ['id' => $x['id']]), action('sortir-equipe', "Retirer de l'équipe", ['id' => $x['id']], "Retirer {$x['email']} de l'équipe ? " . ($x['site'] ? 'Son site d\'artiste reste en place.' : 'Son compte sera supprimé.'), 'link danger'), '</div>';
            }
            echo '</li>';
        }
        echo '</ul><div class="two"><section><h2>Inviter quelqu\'un</h2>';
        $f->open(); $f->field('Nom', 'name', ['required' => true, 'maxlength' => 120]); $f->field('E-mail', 'email', ['type' => 'email', 'required' => true]); $f->field('Rôle', 'role', ['as' => 'select', 'options' => $roles, 'value' => 'gestionnaire']); $f->status(); $f->submit("Envoyer l'invitation");
        echo '</form></section><section><h2>Les rôles</h2><dl class="facts one">';
        foreach (array_diff_key(ROLES, ['artiste' => 1]) as [$l, $d]) echo '<div><dt>', $l, '</dt><dd>', $d, '</dd></div>';
        echo '</dl><p class="fine">Donnez à chacun l\'accès le plus étroit qui lui suffit. Prévoyez au moins deux personnes avec le rôle Administration.</p></section></div>';
    });
}

function admin_settings(): never {
    require_perm('reglages', true);
    $tabs = ['general' => 'Général', 'adhesion' => 'Adhésion', 'email' => 'E-mails', 'legal' => 'Textes légaux'];
    $tab = isset($tabs[get('partie')]) ? get('partie') : 'general';
    $f = new Form($tab);
    if ($f->posted()) {
        $flag = fn(string $k) => $f->has($k) ? '1' : '0';
        $int = function (string $k, int $min, int $max) use ($f): string { $v = $f->raw($k); if (!ctype_digit($v) || (int) $v < $min || (int) $v > $max) $f->errors[$k] = "Entre $min et $max."; return (string) (int) $v; };
        if ($tab === 'general') $v = ['nom' => $f->text('nom', 40, 'Indiquez un nom.'), 'association' => $f->text('association', 120, "Indiquez le nom de l'association."), 'lien_association' => $f->link('lien_association'), 'annonce' => $f->text('annonce', 300), 'masquer_moteurs' => $flag('masquer_moteurs'), 'maintenance' => $flag('maintenance'), 'maintenance_texte' => $f->text('maintenance_texte', 300, 'Indiquez un message.')];
        if ($tab === 'adhesion') $v = ['inscriptions' => $flag('inscriptions'), 'relances' => $flag('relances'), 'delai' => $int('delai', 0, 365), 'max_oeuvres' => $int('max_oeuvres', 1, 2000), 'max_images' => $int('max_images', 10, 10000), 'adresses_reservees' => strtolower($f->area('adresses_reservees', 4000))];
        if ($tab === 'email') {
            $v = ['mail_mode' => $f->choice('mail_mode', ['php' => 1, 'smtp' => 1, 'aucun' => 1] + (setting('mail_mode') === 'fichier' ? ['fichier' => 1] : []), 'Choisissez un mode.'), 'mail_from' => mb_strtolower($f->raw('mail_from')), 'smtp_hote' => $f->text('smtp_hote', 200), 'smtp_port' => $f->raw('smtp_port'), 'smtp_compte' => $f->text('smtp_compte', 254), 'mail_par_heure' => $int('mail_par_heure', 1, 1000)];
            if ($v['mail_mode'] !== 'aucun' && !filter_var($v['mail_from'], FILTER_VALIDATE_EMAIL)) $f->errors['mail_from'] = 'Indiquez une adresse e-mail valide.';
            $v['contact_email'] = mb_strtolower($f->raw('contact_email'));
            if ($v['contact_email'] !== '' && !filter_var($v['contact_email'], FILTER_VALIDATE_EMAIL)) $f->errors['contact_email'] = 'Indiquez une adresse e-mail valide.';
            if (!in_array($v['smtp_port'], ['465', '587'], true)) $f->errors['smtp_port'] = '465 ou 587 : les seuls ports chiffrés.';
            if (!preg_match('~^[a-z0-9.-]*$~iD', $v['smtp_hote'])) $f->errors['smtp_hote'] = 'Nom de serveur invalide.';
            $secret = posted_text('smtp_secret');
            // Changer de serveur sans redonner le mot de passe l'enverrait à un inconnu : on le redemande.
            $moved = $v['smtp_hote'] !== setting('smtp_hote') || $v['smtp_compte'] !== setting('smtp_compte');
            if ($secret !== '') $v['smtp_secret'] = seal($secret);
            elseif ($moved && setting('smtp_secret') !== '') $f->errors['smtp_secret'] = 'Le serveur ou la boîte change : redonnez le mot de passe.';
            elseif ($v['mail_mode'] === 'smtp' && setting('smtp_secret') === '') $f->errors['smtp_secret'] = 'Indiquez le mot de passe de la boîte.';
        }
        if ($tab === 'legal') { foreach (['legal_editeur', 'legal_adresse', 'legal_email', 'legal_directeur', 'legal_hebergeur'] as $k) $v[$k] = $f->area($k, 1000, 'La loi demande cette information.'); }
        if ($f->valid()) {
            $diff = array_keys(array_filter($v, fn($x, $k) => $x !== setting($k), ARRAY_FILTER_USE_BOTH));
            foreach ($diff as $k) set_setting($k, $v[$k]);
            if ($diff) audit('reglages', $tabs[$tab], implode(', ', $diff));
            flash('Réglages enregistrés.');
            redirect("/admin/reglages?partie=$tab");
        }
    }
    admin('Réglages', function () use ($f, $tab, $tabs) {
        echo '<nav class="tabs" aria-label="Partie">';
        foreach ($tabs as $k => $l) echo "<a href=\"?partie=$k\"", $k === $tab ? ' aria-current="page"' : '', ">$l</a>";
        echo '</nav>';
        $f->open('narrow-form');
        $t = fn(string $l, string $k, array $o = []) => $f->field($l, $k, ['value' => setting($k)] + $o);
        if ($tab === 'general') {
            $t('Nom du site', 'nom', ['required' => true, 'maxlength' => 40]);
            $t("Nom de l'association", 'association', ['required' => true, 'maxlength' => 120, 'hint' => 'Avec son article, comme dans une phrase : « membre de l\'Atelier des Beaux-Arts ».']);
            $t("Site de l'association", 'lien_association', ['maxlength' => 300, 'hint' => 'Le logo y renvoie, ainsi que les relances de cotisation.']);
            $t('Annonce en haut du site', 'annonce', ['maxlength' => 300, 'hint' => 'Vide pour ne rien afficher.']);
            $f->check('Cacher tout le site aux moteurs de recherche, tant qu\'il n\'est pas prêt', 'masquer_moteurs', setting('masquer_moteurs') === '1');
            $f->check('Fermer le site pour travaux. L\'équipe garde son accès.', 'maintenance', setting('maintenance') === '1');
            $t('Message pendant les travaux', 'maintenance_texte', ['maxlength' => 300]);
        }
        if ($tab === 'adhesion') {
            $f->check('Les adhérents invités peuvent créer leur site', 'inscriptions', setting('inscriptions') === '1');
            $f->check('Envoyer les relances de cotisation : 30 jours avant, 7 jours avant, à la fin, puis juste avant le masquage', 'relances', setting('relances') === '1');
            $t('Délai de grâce, en jours', 'delai', ['type' => 'number', 'min' => 0, 'max' => 365, 'hint' => 'Durée pendant laquelle un site reste en ligne après la fin de la cotisation.']);
            $t('Œuvres par site, au maximum', 'max_oeuvres', ['type' => 'number', 'min' => 1, 'max' => 2000]);
            $t('Images par site, au maximum', 'max_images', ['type' => 'number', 'min' => 10, 'max' => 10000]);
            $t('Adresses réservées', 'adresses_reservees', ['as' => 'textarea', 'rows' => 4, 'hint' => "Noms qu'aucun artiste ne pourra prendre, par exemple vos sous-domaines existants. Séparés par une virgule ou un retour à la ligne."]);
        }
        if ($tab === 'email') {
            $f->field("Mode d'envoi", 'mail_mode', ['as' => 'select', 'value' => setting('mail_mode'), 'options' => ['smtp' => 'Par une boîte e-mail OVH (conseillé)', 'php' => 'Par le serveur web', 'aucun' => 'Aucun envoi'] + (setting('mail_mode') === 'fichier' ? ['fichier' => 'Essais : dans un fichier'] : [])]);
            $t('Adresse d\'expédition', 'mail_from', ['type' => 'email', 'hint' => 'Une adresse du domaine de l\'association, sinon vos messages finiront en indésirables.']);
            $t('Boîte e-mail', 'smtp_compte', ['maxlength' => 254, 'autocomplete' => 'off', 'hint' => 'Pour le mode par boîte : son adresse complète.']);
            $f->field('Mot de passe de la boîte', 'smtp_secret', ['type' => 'password', 'autocomplete' => 'new-password', 'hint' => setting('smtp_secret') ? 'Enregistré et chiffré. Laissez vide pour le garder.' : 'Il sera chiffré avant d\'être enregistré.']);
            echo '<div class="line">';
            $t('Serveur', 'smtp_hote', ['maxlength' => 200]);
            $t('Port', 'smtp_port', ['maxlength' => 3, 'inputmode' => 'numeric']);
            $t('Messages par heure, au maximum', 'mail_par_heure', ['type' => 'number', 'min' => 1, 'max' => 1000]);
            echo '</div>';
            $t('Prévenir des messages de la page Contact', 'contact_email', ['type' => 'email', 'hint' => 'Vide : l\'adresse de contact des textes légaux est utilisée.']);
            echo '<p class="fine">Après l\'enregistrement, envoyez-vous un essai depuis la page <a href="/admin/emails">E-mails</a>.</p>';
        }
        if ($tab === 'legal') {
            echo '<p>Ces informations remplissent les <a href="/legal/mentions">mentions légales</a> et la page <a href="/legal/confidentialite">Confidentialité</a>. Le texte de ces pages se change dans <a href="/admin/pages">Pages du site</a>. Faites-les relire avant l\'ouverture.</p>';
            foreach (['legal_editeur' => 'Éditeur du site', 'legal_adresse' => 'Adresse', 'legal_email' => 'Contact', 'legal_directeur' => 'Direction de la publication', 'legal_hebergeur' => 'Hébergeur'] as $k => $l) $t($l, $k, ['as' => 'textarea', 'rows' => in_array($k, ['legal_email'], true) ? 1 : 3]);
        }
        $f->status(); $f->submit('Enregistrer'); echo '</form>';
    });
}

const AUDIT_LABELS = ['connexion' => 'Connexion', 'connexion-refusee' => 'Connexion refusée', 'connexion-bloquee' => 'Connexion bloquée', 'confirmation-refusee' => 'Confirmation refusée', 'mot-de-passe-demande' => 'Mot de passe oublié', 'code-refuse' => 'Code refusé', 'inscription' => 'Site créé', 'site-en-ligne' => 'Mise en ligne', 'site-hors-ligne' => 'Mise hors ligne', 'adresse-changee' => 'Adresse changée', 'sous-domaine-a-refaire' => 'Sous-domaine à refaire', 'sous-domaine-active' => 'Sous-domaine activé', 'sous-domaine-desactive' => 'Sous-domaine désactivé', 'site-suspendu' => 'Site suspendu', 'site-retabli' => 'Suspension levée', 'contenu-retire' => 'Contenu retiré', 'contenu-remis' => 'Contenu remis', 'certificat-emis' => 'Certificat émis', 'certificat-annule' => 'Certificat annulé', 'mot-de-passe-change' => 'Mot de passe changé', 'lien-mot-de-passe' => 'Lien de mot de passe envoyé', 'double-authentification' => 'Double authentification', 'acces-de-secours' => 'Accès de secours', 'restauration' => 'Restauration', 'code-de-secours' => 'Code de secours utilisé', 'codes-de-secours' => 'Codes de secours', 'sessions-fermees' => 'Connexions fermées', 'compte-bloque' => 'Compte bloqué', 'compte-debloque' => 'Compte débloqué', 'compte-efface' => 'Compte supprimé', 'email-change' => 'E-mail changé', 'export-donnees' => 'Export d\'un compte', 'export-adherents' => 'Export des adhérents', 'export-journal' => 'Export du journal', 'adherents-enregistres' => 'Adhérents enregistrés', 'adherent-modifie' => 'Adhérent modifié', 'adherent-retire' => 'Adhérent retiré', 'cotisations-prolongees' => 'Cotisations prolongées', 'invitations' => 'Invitations', 'relances' => 'Relances', 'lien-invitation' => 'Lien d\'invitation', 'equipe-ajout' => 'Équipe : invitation', 'equipe-role' => 'Équipe : rôle changé', 'equipe-relance' => 'Équipe : lien renvoyé', 'equipe-depart' => 'Équipe : départ', 'reglages' => 'Réglages', 'page-creee' => 'Page créée', 'page-modifiee' => 'Page modifiée', 'page-supprimee' => 'Page supprimée', 'page-restauree' => 'Page restaurée', 'sauvegarde' => 'Sauvegarde créée', 'annonce' => 'Message aux adhérents', 'annonce-arretee' => 'Envoi arrêté', 'annonces-refusees' => 'Annonces refusées', 'annonces-reprises' => 'Annonces reprises', 'texte-email' => 'Texte d\'e-mail', 'message-supprime' => 'Message supprimé', 'images-telechargees' => 'Images téléchargées', 'images-remises' => 'Images remises', 'sauvegarde-telechargee' => 'Sauvegarde téléchargée', 'mise-a-jour' => 'Mise à jour de la base', 'tache-en-echec' => 'Tâche en échec', 'signalement-clos' => 'Signalement classé', 'signalement-rouvert' => 'Signalement rouvert', 'agenda-ajout' => 'Agenda : ajout', 'agenda-suppression' => 'Agenda : suppression', 'exposition-creee' => 'Exposition créée', 'exposition-modifiee' => 'Exposition modifiée', 'exposition-supprimee' => 'Exposition supprimée', 'email-annule' => 'E-mail retiré'];
function admin_audit(): never {
    $u = require_perm('journal');
    $where = '1 = 1'; $p = [];
    if (($q = get('q')) !== '') { $where = '(who LIKE ? OR target LIKE ? OR detail LIKE ? OR ip = ?)'; $p = [like($q), like($q), like($q), $q]; }
    if (get('etat') !== '') { $where .= ' AND action = ?'; $p[] = get('etat'); }
    if (get('export') === '1') {
        require_recent($u);
        audit('export-journal', $u['email']);
        csv('journal', ['Date', 'Qui', 'Quoi', 'Sur quoi', 'Détail', 'Adresse IP'], array_map('array_values', rows("SELECT at, who, action, target, detail, ip FROM audit WHERE $where ORDER BY id DESC LIMIT 50000", $p)));
    }
    [$list, $total, $page, $size] = paged('SELECT *', "FROM audit WHERE $where", $p, 'id DESC', 100);
    admin('Journal', function () use ($list, $total, $page, $size) {
        $acts = ['' => 'Tout'];
        foreach (rows('SELECT DISTINCT action FROM audit') as $a) $acts[$a['action']] = AUDIT_LABELS[$a['action']] ?? $a['action'];
        asort($acts);
        echo '<p class="lead">Connexions, décisions et changements importants. Gardé un an, puis effacé.</p>';
        search_bar('Personne, cible ou adresse IP', $acts);
        if (!$list) { echo '<p class="empty">Rien ne correspond.</p>'; return; }
        echo '<div class="table"><table><thead><tr><th>Date</th><th>Qui</th><th>Quoi</th><th>Sur quoi</th><th>Adresse IP</th></tr></thead><tbody>';
        foreach ($list as $a) echo '<tr><td>', h(stamp($a['at'])), '</td><td>', h($a['who'] ?: 'Visiteur'), '</td><td>', h(AUDIT_LABELS[$a['action']] ?? $a['action']), '</td><td>', h($a['target']), $a['detail'] ? '<small>' . h($a['detail']) . '</small>' : '', '</td><td>', h($a['ip']), '</td></tr>';
        echo '</tbody></table></div>';
        pager($total, $page, $size);
    }, '<a class="btn ghost small" href="?' . h(http_build_query(['export' => 1, 'q' => get('q'), 'etat' => get('etat')])) . '">Exporter</a>');
}

function admin_backups(): never {
    require_perm('sauvegardes', method() === 'POST');
    if (doing('creer')) {
        try { $n = backup(); mirror_files(); audit('sauvegarde', $n); flash('Sauvegarde créée. Téléchargez-la et gardez-la ailleurs que chez OVH.'); }
        catch (Throwable $e) { error_log((string) $e); flash('La sauvegarde a échoué : ' . $e->getMessage(), 'bad'); }
        redirect('/admin/sauvegardes');
    }
    if (doing('remettre')) {
        try { $n = restore_files(); audit('images-remises', plural($n, 'fichier')); flash($n ? plural($n, 'fichier remis', 'fichiers remis') . ' en place.' : 'Aucune image ne manque.'); }
        catch (Throwable $e) { error_log((string) $e); flash('Échec : ' . $e->getMessage(), 'bad'); }
        redirect('/admin/sauvegardes');
    }
    admin('Sauvegardes', function () {
        $list = backups();
        echo '<p class="lead">La base et les images sont copiées chaque jour. Une panne grave chez OVH emporterait aussi ces copies : téléchargez-les une fois par mois et rangez-les ailleurs.</p><h2>Base de données</h2><p>Les 14 dernières copies sont gardées, pas plus de 30 jours.</p>';
        if (!$list) echo '<p class="empty">Aucune sauvegarde pour l\'instant.</p>';
        else {
            echo '<div class="table"><table><thead><tr><th>Date</th><th>Taille</th><th></th></tr></thead><tbody>';
            foreach ($list as $f) echo '<tr><td>', h(stamp(date('Y-m-d H:i:s', filemtime($f)))), '</td><td class="n">', nb(round(filesize($f) / 1024)), ' Ko</td><td><a href="/admin/sauvegardes/', h(basename($f)), '">Télécharger</a></td></tr>';
            echo '</tbody></table></div>';
        }
        $lots = file_lots(); $done = json_decode(setting('lots_telecharges'), true) ?: [];
        echo '<h2>Images</h2><p>Une image effacée par erreur reste 30 jours dans la copie. ', setting('images_telechargees') ? 'Dernier téléchargement le ' . h(stamp(setting('images_telechargees'))) . '.' : 'Vous ne les avez jamais téléchargées.', '</p>';
        if (!$lots) echo '<p class="empty">Aucune image pour l\'instant.</p>';
        else {
            echo '<div class="table"><table><thead><tr><th>Lot</th><th>Images envoyées</th><th>Taille</th><th></th></tr></thead><tbody>';
            foreach ($lots as $i => $l) {
                $d = fn($x) => day(date('Y-m-d', $x[2]));
                echo '<tr><td>', $i + 1, '</td><td>du ', h($d($l[0])), ' au ', h($d(end($l))), '</td><td class="n">', nb(round(array_sum(array_column($l, 3)) / 1048576, 1)), ' Mo</td><td><a href="/admin/sauvegardes/images/', $i + 1, '">Télécharger</a> ', ($done[$i] ?? '') === lot_mark($l) ? tag('Déjà fait', 'good') : tag('Nouveau', 'warn'), '</td></tr>';
            }
            echo '</tbody></table></div>';
        }
        if ($n = count(lost_files())) echo '<p class="notice bad">', plural($n, 'fichier manque', 'fichiers manquent'), ' mais ', $n > 1 ? 'existent' : 'existe', ' dans la copie. ', action('remettre', 'Remettre en place', [], '', 'btn small'), '</p>';
        echo '<section class="box"><h2>À garder ailleurs</h2><p>Une copie de la base, tous les lots d\'images et le fichier <code>config/config.php</code>, que vous récupérez par FTP. Les images déjà téléchargées n\'ont pas à l\'être une seconde fois : seuls les lots marqués « Nouveau » ont changé.</p><p>Ces fichiers contiennent des données personnelles : rangez-les dans un endroit protégé. La marche à suivre pour restaurer est dans le fichier LISEZMOI.</p></section>';
    }, action('creer', 'Sauvegarder maintenant', [], '', 'btn small'));
}
function lot_mark(array $l): string { return substr(sha(implode(',', array_column($l, 0))), 0, 16); }
function admin_backup_images(string $n): never {
    require_perm('sauvegardes', true);
    $l = file_lots()[(int) $n - 1] ?? not_found();
    audit('images-telechargees', "Lot $n");
    send_zip('images-' . date('Y-m-d') . "-lot-$n.zip", $l, function () use ($n, $l) {
        $done = json_decode((string) val("SELECT value FROM settings WHERE name = 'lots_telecharges'"), true) ?: [];
        $done[(int) $n - 1] = lot_mark($l);
        set_setting('lots_telecharges', json_encode($done));
        set_setting('images_telechargees', date('Y-m-d H:i:s'));
    });
}
function admin_backup_file(string $name): never {
    require_perm('sauvegardes', true);
    if (!in_array(backup_dir() . "/$name", backups(), true)) not_found();
    audit('sauvegarde-telechargee', $name);
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/gzip');
    header("Content-Disposition: attachment; filename=\"$name\"");
    header('Content-Length: ' . filesize(backup_dir() . "/$name"));
    readfile(backup_dir() . "/$name");
    exit;
}

function admin_system(): never {
    require_perm('systeme', method() === 'POST');
    if (doing('migrer')) { backup(); $n = migrate(); audit('mise-a-jour', "Version $n"); flash('Base mise à jour.'); redirect('/admin/systeme'); }
    if (doing('passer')) { flash('Tâches lancées : ' . implode(' ; ', cron()) . '.'); redirect('/admin/systeme'); }
    admin('État du système', function () {
        echo '<ul class="health">';
        foreach (health() as [$s, $t, $d]) echo '<li>', tag(['ok' => 'Bien', 'attention' => 'À voir', 'mal' => 'À corriger'][$s], ['ok' => 'good', 'attention' => 'warn', 'mal' => 'bad'][$s]), '<div><strong>', h($t), '</strong><p>', h($d), '</p></div></li>';
        echo '</ul><div class="acts">', schema_version() < max(array_keys(migrations())) ? action('migrer', 'Mettre la base à jour', [], '', 'btn') : '', action('passer', 'Lancer les tâches maintenant', [], '', 'btn ghost'), '</div>';
        $use = (int) val('SELECT COALESCE(SUM(bytes), 0) FROM images');
        echo '<dl class="facts"><div><dt>Version</dt><dd>', VERSION, '</dd></div><div><dt>Images</dt><dd>', nb((int) val('SELECT COUNT(*) FROM images')), ', soit ', nb(round($use / 1048576, 1)), ' Mo</dd></div><div><dt>Base de données</dt><dd>', h((string) val('SELECT VERSION()')), '</dd></div></dl>';
        $log = ROOT . '/data/journaux/php-' . date('Y-m') . '.log';
        $tail = is_file($log) ? array_slice(explode("\n", (string) file_get_contents($log, false, null, max(0, filesize($log) - 12000))), -40) : [];
        echo '<h2>Erreurs récentes</h2>', trim(implode('', $tail)) !== '' ? '<pre class="log" tabindex="0">' . h(implode("\n", $tail)) . '</pre>' : '<p>Aucune erreur ce mois-ci.</p>';
    });
}
