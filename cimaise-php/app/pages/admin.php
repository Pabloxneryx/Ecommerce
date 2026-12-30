<?php
declare(strict_types=1);

// Cadre commun de l'administration, tableau de bord et sites d'artistes.
const ADMIN_NAV = [
    '' => ['tableau' => ['/admin', 'Tableau de bord']],
    'Membres' => ['adherents' => ['/admin/adherents', 'Adhérents'], 'sites' => ['/admin/sites', "Sites d'artistes"], 'messages' => ['/admin/messages', 'Messages reçus'], 'annonces' => ['/admin/ecrire', 'Écrire aux adhérents']],
    'Contenus' => ['pages' => ['/admin/pages', 'Pages du site'], 'contenus' => ['/admin/contenus', 'Contenus publiés'], 'signalements' => ['/admin/signalements', 'Signalements'], 'agenda' => ['/admin/agenda', 'Agenda'], 'expositions' => ['/admin/expositions', 'Expositions'], 'certificats' => ['/admin/certificats', 'Certificats']],
    'Technique' => ['equipe' => ['/admin/equipe', 'Équipe'], 'adresses' => ['/admin/adresses', 'Adresses'], 'emails' => ['/admin/emails', 'E-mails'], 'reglages' => ['/admin/reglages', 'Réglages'], 'sauvegardes' => ['/admin/sauvegardes', 'Sauvegardes'], 'journal' => ['/admin/journal', 'Journal'], 'systeme' => ['/admin/systeme', 'État du système']],
];
function open_reports(): int { return (int) val('SELECT COUNT(*) FROM reports WHERE closed_at IS NULL'); }

function open_messages(): int { return db_ready(3) ? (int) val('SELECT COUNT(*) FROM contact_messages WHERE closed_at IS NULL') : 0; }

function admin(string $title, callable $body, string $aside = ''): never {
    $u = user();
    document("$title · Administration", function () use ($title, $body, $aside, $u) {
        $path = '/' . trim((string) strtok($_SERVER['REQUEST_URI'], '?'), '/');
        ob_start();
        foreach (ADMIN_NAV as $group => $links) {
            $links = array_filter($links, fn($p) => can($p), ARRAY_FILTER_USE_KEY);
            if (!$links) continue;
            echo $group ? '<p>' . h($group) . '</p>' : '', '<ul>';
            foreach ($links as $p => [$href, $l]) {
                $on = $path === $href || ($href !== '/admin' && str_starts_with($path, "$href/"));
                $n = match ($p) { 'signalements' => open_reports(), 'messages' => open_messages(), default => 0 };
                echo '<li><a href="', $href, '"', $on ? ' aria-current="page"' : '', '>', h($l), $n ? " <b>$n<span class=\"sr-only\"> à traiter</span></b>" : '', '</a></li>';
            }
            echo '</ul>';
        }
        $nav = ob_get_clean(); ?>
<a href="#contenu" class="skip">Aller au contenu</a>
<header class="admin-top"><div class="brands"><a href="/admin" class="brand"><?= h(setting('nom')) ?></a><?= logo() ?></div>
<nav aria-label="Compte"><a href="/">Voir le site</a><?= val('SELECT 1 FROM sites WHERE user_id = ?', [$u['id']]) ? '<a href="/espace">Mon espace</a>' : '' ?><a href="/espace/securite">Sécurité</a><?= action('sortir', 'Se déconnecter', [], '', 'link', 'formaction="/deconnexion"') ?></nav></header>
<div class="admin">
<nav class="admin-nav" aria-label="Administration"><?= $nav ?></nav>
<details class="admin-menu"><summary>Menu : <?= h($title) ?></summary><nav aria-label="Administration, menu"><?= $nav ?></nav></details>
<main id="contenu"><div class="head"><h1><?= h($title) ?></h1><?= $aside ?></div><?= take_flash() ?><?php $body() ?></main></div><?php
    }, ['noindex' => true, 'admin' => true]);
}

/** Découpe une liste en pages. Renvoie [lignes, total, page]. */
function paged(string $select, string $from, array $p, string $order, int $size = 50): array {
    $total = (int) val("SELECT COUNT(*) $from", $p);
    $page = max(1, min((int) ceil($total / $size) ?: 1, (int) get('page')));
    return [rows("$select $from ORDER BY $order LIMIT $size OFFSET " . ($page - 1) * $size, $p), $total, $page, $size];
}
function pager(int $total, int $page, int $size): void {
    $last = (int) ceil($total / $size);
    if ($last < 2) return;
    $l = fn(int $n) => h('?' . http_build_query(['page' => $n] + array_filter($_GET, 'is_string')));
    echo '<nav class="pager" aria-label="Pages">', $page > 1 ? '<a href="' . $l($page - 1) . '" rel="prev">Page précédente</a>' : '<span></span>', "<span>Page $page sur $last</span>", $page < $last ? '<a href="' . $l($page + 1) . '" rel="next">Page suivante</a>' : '<span></span>', '</nav>';
}
/** Recherche et filtre au-dessus d'une liste. */
function search_bar(string $placeholder, array $states = [], string $name = 'etat', string $label = 'Afficher'): void {
    echo '<form method="get" class="filters"><div class="field"><label for="q">Rechercher</label><input id="q" type="search" name="q" value="', h(get('q')), '" placeholder="', h($placeholder), '"></div>';
    if ($states) {
        echo '<div class="field"><label for="etat">', h($label), '</label><select id="etat" name="', $name, '" data-auto>';
        foreach ($states as $k => $l) echo '<option value="', h($k), '"', get($name) === (string) $k ? ' selected' : '', '>', h($l), '</option>';
        echo '</select></div>';
    }
    echo '<button class="btn ghost">Filtrer</button>', get('q') !== '' || get($name) !== '' ? '<a href="' . h((string) strtok($_SERVER['REQUEST_URI'], '?')) . '">Tout afficher</a>' : '', '</form>';
}
function tag(string $text, string $kind = ''): string { return '<span class="tag ' . $kind . '">' . h($text) . '</span>'; }
/** Protège des formules cachées dans un tableur. */
function csv_cell(mixed $v): string {
    $v = (string) $v;
    if ($v !== '' && str_contains("=+-@\t\r", $v[0])) $v = "'$v";
    return '"' . str_replace('"', '""', $v) . '"';
}
function csv(string $name, array $head, iterable $lines): never {
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: text/csv; charset=utf-8');
    header("Content-Disposition: attachment; filename=\"$name-" . date('Y-m-d') . '.csv"');
    header('Cache-Control: private, no-store');
    echo "\u{feff}", implode(';', array_map('csv_cell', $head)), "\r\n";
    foreach ($lines as $l) echo implode(';', array_map('csv_cell', $l)), "\r\n";
    exit;
}
/** Écrit à un artiste au nom de l'association. */
function write_artist(int $uid, string $subject, string $text): void {
    $email = val('SELECT email FROM users WHERE id = ?', [$uid]);
    $reply = filter_var(setting('legal_email'), FILTER_VALIDATE_EMAIL) ? setting('legal_email') : '';
    if ($email) send_mail('moderation', $email, $subject, "Bonjour,\n\n$text\n\n" . ($reply ? "Pour en parler, répondez à ce message.\n\n" : '') . asso(true), $reply);
}

function site_state(array $s): string {
    if ($s['suspended']) return tag('Suspendu', 'bad');
    if ($s['disabled'] ?? 0) return tag('Compte bloqué', 'bad');
    if (!$s['active']) return tag('Cotisation terminée', 'warn');
    return $s['published'] ? tag('En ligne', 'good') : tag('Brouillon');
}

function admin_home(): never {
    require_perm('tableau');
    admin('Tableau de bord', function () {
        $m = row("SELECT COUNT(*) AS n, COALESCE(SUM(paid_until >= CURDATE()), 0) AS ok, COALESCE(SUM(paid_until BETWEEN CURDATE() AND CURDATE() + INTERVAL 30 DAY), 0) AS soon, COALESCE(SUM(paid_until >= CURDATE() AND user_id IS NULL), 0) AS none, COALESCE(SUM(paid_until >= CURDATE() AND user_id IS NULL AND invited_at IS NULL), 0) AS invite FROM members");
        $online = (int) val('SELECT COUNT(*) FROM sites s WHERE ' . sql_public());
        $tiles = [[$online, $online > 1 ? 'sites en ligne' : 'site en ligne', 'sur ' . plural((int) val('SELECT COUNT(*) FROM sites'), 'créé'), 'sites', '/admin/sites'],
            [$m['ok'], 'adhérents à jour', 'sur ' . nb($m['n']), 'adherents', '/admin/adherents'],
            [$m['soon'], 'cotisations à renouveler', 'dans les 30 jours', 'adherents', '/admin/adherents?etat=bientot'],
            [(int) val('SELECT COUNT(*) FROM artworks w JOIN sites s ON s.user_id = w.user_id WHERE w.visible = 1 AND w.blocked = 0 AND ' . sql_public()), 'œuvres visibles', '', 'contenus', '/admin/contenus']];
        echo '<ul class="tiles">';
        foreach ($tiles as [$n, $l, $sub, $perm, $href]) echo '<li>', can($perm) ? "<a href=\"$href\">" : '<div>', '<strong>', nb($n), '</strong><span>', h($l), '</span><small>', h($sub), '</small>', can($perm) ? '</a>' : '</div>', '</li>';
        echo '</ul>';
        $todo = [];
        if (can('signalements') && $n = open_reports()) $todo[] = [plural($n, 'signalement') . ' à traiter', '/admin/signalements'];
        if (can('messages') && $n = open_messages()) $todo[] = [plural($n, 'message reçu', 'messages reçus') . ' à traiter', '/admin/messages'];
        if (can('adherents') && $m['invite']) $todo[] = [plural((int) $m['invite'], 'adhérent') . ' à jour et jamais ' . ($m['invite'] > 1 ? 'invités' : 'invité'), '/admin/adherents?etat=a-inviter'];
        if (can('adresses')) foreach (moved_subdomains() as $x) $todo[] = ["{$x['name']} a changé d'adresse : sous-domaine à refaire", '/admin/adresses'];
        if (can('systeme')) foreach (health() as [$s, $t]) if ($s === "mal") $todo[] = ["À corriger : $t", '/admin/systeme'];
        echo '<h2>À faire</h2>', $todo ? '<ul class="todo">' : '<p>Rien à signaler.</p>';
        foreach ($todo as [$t, $href]) echo '<li><a href="', $href, '">', h($t), '</a></li>';
        echo $todo ? '</ul>' : '';
        $days = views_by_day();
        echo '<h2>Fréquentation</h2>';
        if (array_sum($days)) { echo '<p class="big"><strong>', nb(array_sum($days)), '</strong> pages vues sur les sites d\'artistes en 30 jours</p>'; visit_chart($days); } else echo '<p>Aucune visite sur les sites d\'artistes depuis 30 jours.</p>';
        $new = rows('SELECT s.*, ' . sql_active('s.user_id') . ' AS active FROM sites s ORDER BY s.created_at DESC, s.user_id DESC LIMIT 6');
        if ($new) {
            echo '<h2>Derniers sites créés</h2><ul class="rows">';
            foreach ($new as $s) echo '<li><div class="grow"><a href="/admin/sites/', $s['user_id'], '"><strong>', h($s['name']), '</strong></a><p>', h($s['discipline']), ', créé le ', h(day($s['created_at'])), '</p></div>', site_state($s), '</li>';
            echo '</ul>';
        }
    });
}
/** Artistes dont l'adresse a changé alors que leur sous-domaine était en service. */
function moved_subdomains(): array {
    return rows("SELECT DISTINCT s.user_id, s.name, s.slug FROM audit a JOIN sites s ON s.slug = a.target WHERE a.action = 'sous-domaine-a-refaire' AND a.at > NOW() - INTERVAL 60 DAY AND s.subdomain = 0 ORDER BY s.name");
}

function admin_sites(): never {
    require_perm('sites');
    $on = sql_active('s.user_id');
    $where = ['1 = 1']; $p = [];
    if (($q = get('q')) !== '') { $where[] = '(s.name LIKE ? OR s.slug LIKE ? OR u.email LIKE ?)'; array_push($p, like($q), like($q), like($q)); }
    $where[] = match (get('etat')) { 'en-ligne' => sql_public(), 'brouillon' => "s.published = 0 AND s.suspended = 0 AND $on", 'suspendu' => 's.suspended = 1', 'masque' => "s.suspended = 0 AND NOT $on", default => '1 = 1' };
    [$list, $total, $page, $size] = paged("SELECT s.*, u.email, u.disabled, u.last_login_at, $on AS active, (SELECT COUNT(*) FROM artworks w WHERE w.user_id = s.user_id) AS works", 'FROM sites s JOIN users u ON u.id = s.user_id WHERE ' . implode(' AND ', $where), $p, 's.name, s.user_id');
    admin("Sites d'artistes", function () use ($list, $total, $page, $size) {
        search_bar('Nom, adresse ou e-mail', ['' => 'Tous les sites', 'en-ligne' => 'En ligne', 'brouillon' => 'Brouillons', 'masque' => 'Cotisation terminée', 'suspendu' => 'Suspendus']);
        echo '<p>', plural($total, 'site'), '</p>';
        if ($list) {
            echo '<div class="table"><table><thead><tr><th>Artiste</th><th>État</th><th>Œuvres</th><th>Créé le</th><th>Dernière connexion</th></tr></thead><tbody>';
            foreach ($list as $s) echo '<tr><td><a href="/admin/sites/', $s['user_id'], '"><strong>', h($s['name']), '</strong></a><small>', h(bare(site_url($s))), '</small></td><td>', site_state($s), '</td><td class="n">', $s['works'], '</td><td>', h(day($s['created_at'])), '</td><td>', $s['last_login_at'] ? h(day($s['last_login_at'])) : 'jamais', '</td></tr>';
            echo '</tbody></table></div>';
        }
        pager($total, $page, $size);
    });
}

function admin_site(string $id): never {
    $me = require_perm('sites');
    $uid = (int) $id;
    $s = row('SELECT s.*, u.email, u.name AS account, u.role, u.disabled, u.totp_on, u.last_login_at, ' . sql_active('s.user_id') . ' AS active FROM sites s JOIN users u ON u.id = s.user_id WHERE s.user_id = ?', [$uid]) ?? not_found();
    $here = "/admin/sites/$uid";
    $sus = new Form('suspendre'); $mail = new Form('changer-email'); $slug = new Form('changer-adresse'); $del = new Form('effacer');

    if ($sus->posted()) {
        require_perm('contenus');
        $why = $sus->area('reason', 1000, 'Expliquez pourquoi : l\'artiste lira ce texte.');
        if ($sus->valid()) {
            run('UPDATE sites SET suspended = 1, suspended_reason = ? WHERE user_id = ?', [$why, $uid]);
            audit('site-suspendu', $s['slug'], $why);
            write_artist($uid, 'Votre site est suspendu', "Votre site a été suspendu par la modération et n'est plus visible du public. Rien n'est effacé.\n\nMotif : $why");
            flash('Site suspendu.');
            redirect($here);
        }
    }
    if (doing('retablir')) {
        require_perm('contenus');
        run("UPDATE sites SET suspended = 0, suspended_reason = '' WHERE user_id = ?", [$uid]);
        audit('site-retabli', $s['slug']);
        if ($s['suspended']) write_artist($uid, 'Votre site est rétabli', "La suspension de votre site est levée. Il est de nouveau visible s'il était en ligne : " . site_url($s));
        flash('Suspension levée.');
        redirect($here);
    }
    if (doing('lien')) {
        require_perm('comptes', true);
        if (!can_mail()) flash("L'envoi d'e-mails n'est pas réglé.", 'bad');
        else {
            send_mail('compte', $s['email'], 'Choisir un nouveau mot de passe', "Bonjour,\n\nVoici un lien pour choisir un nouveau mot de passe, valable 24 heures :\n" . reset_link($uid, 24) . "\n\n" . asso(true));
            audit('lien-mot-de-passe', $s['email']);
            flash('Lien envoyé à ' . $s['email'] . '.');
        }
        redirect($here);
    }
    if (doing('deconnecter')) { require_perm('comptes', true); $n = kill_sessions($uid); audit('sessions-fermees', $s['email']); flash(plural($n, 'appareil déconnecté', 'appareils déconnectés') . '.'); redirect($here); }
    if (doing('retirer-double')) {
        require_perm('comptes', true);
        if ($uid === (int) $me['id']) { flash('Vous ne pouvez pas retirer la vôtre ici.', 'bad'); redirect($here); }
        run("UPDATE users SET totp_on = 0, totp_secret = '', totp_step = 0 WHERE id = ?", [$uid]);
        run('DELETE FROM recovery_codes WHERE user_id = ?', [$uid]);
        kill_sessions($uid);
        audit('double-authentification', $s['email'], "Retirée par l'administration");
        send_mail('securite', $s['email'], 'Double authentification retirée', "Bonjour,\n\nÀ votre demande, l'association a retiré la double authentification de votre compte. Vous pouvez la remettre en place depuis la page Sécurité.\n\nSi vous n'avez rien demandé, écrivez-nous tout de suite.");
        flash('Double authentification retirée.');
        redirect($here);
    }
    if (doing('bloquer')) {
        require_perm('comptes', true);
        if ($uid === (int) $me['id']) { flash('Vous ne pouvez pas bloquer votre propre compte.', 'bad'); redirect($here); }
        run('UPDATE users SET disabled = 1 - disabled WHERE id = ?', [$uid]);
        kill_sessions($uid);
        audit($s['disabled'] ? 'compte-debloque' : 'compte-bloque', $s['email']);
        redirect($here);
    }
    if ($mail->posted()) {
        require_perm('comptes', true);
        $new = $mail->email();
        if ($mail->valid()) {
            try {
                run('UPDATE users SET email = ? WHERE id = ?', [$new, $uid]);
                run('DELETE FROM password_resets WHERE user_id = ?', [$uid]);
                kill_sessions($uid, $uid === (int) $me['id'] ? (int) $me['sid'] : null);
                audit('email-change', $s['email'], "Nouvelle adresse : $new");
                foreach ([$s['email'], $new] as $to) send_mail('securite', $to, "L'adresse de votre compte a changé", "Bonjour,\n\nL'association a remplacé l'adresse e-mail de votre compte " . setting('nom') . " : {$s['email']} devient $new.\n\nSi vous n'avez rien demandé, écrivez-nous tout de suite.");
                flash('Adresse e-mail changée.');
                redirect($here);
            } catch (PDOException $e) { if (!duplicate($e)) throw $e; $mail->fail('Un autre compte utilise déjà cette adresse.', 'email'); }
        }
    }
    if ($slug->posted()) {
        require_perm('adresses', true);
        $new = strtolower($slug->raw('slug'));
        if ($new === $s['slug']) redirect($here);
        if ($e = slug_error($new)) $slug->errors['slug'] = $e;
        elseif (!slug_free($new, $uid)) $slug->errors['slug'] = 'Cette adresse est déjà prise.';
        if ($slug->valid()) {
            tx(fn() => change_slug($s, $new));
            write_artist($uid, "L'adresse de votre site a changé", "Votre site se trouve maintenant ici : " . url("/$new") . "\n\nL'ancienne adresse et vos QR codes continuent de fonctionner.");
            flash('Adresse changée.');
            redirect($here);
        }
    }
    if (doing('exporter')) { require_perm('comptes', true); audit('export-donnees', $s['email'], "Par l'administration"); export_account($uid); }
    if ($del->posted()) {
        require_perm('comptes', true);
        if ($uid === (int) $me['id']) $del->fail('Votre propre compte se supprime depuis la page Compte de votre espace.');
        elseif ($s['role'] !== 'artiste') $del->fail("Retirez d'abord cette personne de l'équipe.");
        elseif ($del->raw('confirm') !== $s['slug']) $del->fail("Recopiez exactement « {$s['slug']} ».", 'confirm');
        else {
            delete_account($uid);
            audit('compte-efface', $s['email'], "Site {$s['slug']}, par l'administration");
            flash("Le compte de {$s['name']} est supprimé.");
            redirect('/admin/sites');
        }
    }

    admin($s['name'], function () use ($s, $uid, $me, $sus, $mail, $slug, $del) {
        $url = site_url($s);
        $c = row('SELECT (SELECT COUNT(*) FROM artworks WHERE user_id = ?) AS works, (SELECT COUNT(*) FROM posts WHERE user_id = ?) AS posts, (SELECT COUNT(*) FROM certificates WHERE user_id = ?) AS certs, (SELECT COALESCE(SUM(bytes), 0) FROM images WHERE user_id = ?) AS bytes, (SELECT COUNT(*) FROM reports WHERE user_id = ?) AS reports', array_fill(0, 5, $uid));
        $m = row('SELECT id, paid_until FROM members WHERE user_id = ?', [$uid]);
        echo '<p>', site_state($s), ' <a href="', h($s['published'] && $s['active'] && !$s['suspended'] ? $url : '/' . $s['slug']), '">', h(bare($url)), '</a></p>';
        if ($s['suspended']) echo '<p class="notice bad">Suspendu : ', h($s['suspended_reason'] ?: 'sans motif'), '</p>';
        $facts = ['E-mail' => can('comptes') || can('adherents') ? $s['email'] : '', 'Discipline' => join_([$s['discipline'], $s['city']]), 'Contenu' => join_([plural((int) $c['works'], 'œuvre'), plural((int) $c['posts'], 'actualité'), plural((int) $c['certs'], 'certificat')]), 'Place occupée' => nb(round($c['bytes'] / 1048576, 1)) . ' Mo',
            'Créé le' => day($s['created_at']), 'Dernière connexion' => stamp($s['last_login_at']), 'Double authentification' => $s['totp_on'] ? 'Activée' : 'Non', 'Signalements reçus' => (string) $c['reports'], 'Rôle' => $s['role'] !== 'artiste' ? ROLES[$s['role']][0] : ''];
        echo '<dl class="facts">';
        foreach (array_filter($facts, fn($x) => $x !== '') as $k => $v) echo '<div><dt>', $k, '</dt><dd>', h($v), '</dd></div>';
        if ($m) echo '<div><dt>Cotisation</dt><dd>', can('adherents') ? '<a href="/admin/adherents/' . $m['id'] . '">jusqu\'au ' . h(day($m['paid_until'])) . '</a>' : 'jusqu\'au ' . h(day($m['paid_until'])), '</dd></div>';
        echo '</dl>';
        if (can('contenus')) {
            echo '<section class="box"><h2>Modération</h2><p><a href="/admin/contenus?artiste=', $uid, '">Voir ses œuvres, actualités et dates</a></p>';
            if ($s['suspended']) echo action('retablir', 'Lever la suspension', [], '', 'btn');
            else { $sus->open(); $sus->field('Motif de la suspension', 'reason', ['as' => 'textarea', 'rows' => 3, 'required' => true, 'maxlength' => 1000, 'hint' => "Envoyé à l'artiste et affiché dans son espace. Le site disparaît du public, rien n'est effacé."]); $sus->status(); $sus->submit('Suspendre le site', 'btn red'); echo '</form>'; }
            echo '</section>';
        }
        if (can('comptes')) {
            echo '<section class="box"><h2>Compte</h2><div class="acts">', action('lien', 'Envoyer un lien de mot de passe', [], '', 'btn ghost small'), action('deconnecter', 'Fermer ses connexions', [], '', 'btn ghost small'), action('exporter', 'Exporter ses données', [], '', 'btn ghost small');
            if ($uid !== (int) $me['id']) {
                if ($s['totp_on']) echo action('retirer-double', 'Retirer la double authentification', [], "À faire seulement si vous avez vérifié l'identité de la personne, par téléphone par exemple. Continuer ?", 'btn ghost small');
                echo action('bloquer', $s['disabled'] ? 'Débloquer le compte' : 'Bloquer le compte', [], $s['disabled'] ? '' : 'La personne ne pourra plus se connecter. Continuer ?', 'btn ghost small');
            }
            echo '</div><div class="two">';
            $mail->open(); $mail->field('Adresse e-mail de connexion', 'email', ['type' => 'email', 'required' => true, 'value' => $s['email'], 'autocomplete' => 'off']); $mail->status(); $mail->submit('Changer', 'btn ghost'); echo '</form>';
            $slug->open(); $slug->field('Adresse du site', 'slug', ['required' => true, 'maxlength' => 40, 'value' => $s['slug'], 'hint' => "L'ancienne adresse renverra vers la nouvelle."]); $slug->status(); $slug->submit('Changer', 'btn ghost'); echo '</form></div></section>';
            echo '<section class="box"><h2>Supprimer</h2><p>Efface le compte, le site, les images, les messages et les certificats. C\'est définitif ; proposez d\'abord un export à l\'artiste.</p>';
            $del->open(); $del->field("Pour confirmer, recopiez « {$s['slug']} »", 'confirm', ['required' => true, 'autocomplete' => 'off']); $del->status(); $del->submit('Supprimer définitivement', 'btn red'); echo '</form></section>';
        }
    });
}
