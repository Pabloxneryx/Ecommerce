<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

const CONTENTS = ['oeuvres' => ['Œuvres', 'artworks', 'title', "l'œuvre"], 'actualites' => ['Actualités', 'posts', 'title', "l'actualité"], 'dates' => ['Dates', 'events', 'title', 'la date']];
function admin_content(): never {
    require_perm('contenus');
    $type = isset(CONTENTS[get('type')]) ? get('type') : 'oeuvres';
    [, $table, , $the] = CONTENTS[$type];
    if (doing('retirer') || doing('remettre')) {
        $x = row("SELECT x.id, x.title, x.user_id, x.blocked, s.slug FROM $table x JOIN sites s ON s.user_id = x.user_id WHERE x.id = ?", [(int) ($_POST['id'] ?? 0)]);
        if ($x) {
            $on = doing('retirer');
            run("UPDATE $table SET blocked = ? WHERE id = ?", [$on, $x['id']]);
            audit($on ? 'contenu-retire' : 'contenu-remis', "{$x['slug']} : {$x['title']}", $the);
            if ($on && !$x['blocked']) write_artist((int) $x['user_id'], 'Un contenu de votre site a été retiré', "La modération a retiré $the « {$x['title']} » de votre site : le public ne peut plus la voir. Elle reste dans votre espace.");
            flash($on ? "« {$x['title']} » n'est plus visible. L'artiste est prévenu par e-mail." : "« {$x['title']} » est de nouveau visible.");
        }
        redirect($_SERVER['REQUEST_URI']);
    }
    $where = ['1 = 1']; $p = [];
    if (($q = get('q')) !== '') { $where[] = '(x.title LIKE ? OR s.name LIKE ? OR x.' . ($type === 'actualites' ? 'body' : 'description') . ' LIKE ?)'; array_push($p, like($q), like($q), like($q)); }
    if ($a = (int) get('artiste')) { $where[] = 'x.user_id = ?'; $p[] = $a; }
    if (get('etat') === 'retires') $where[] = 'x.blocked = 1';
    [$list, $total, $page, $size] = paged("SELECT x.*, s.name AS artist, s.slug, s.subdomain, s.published", "FROM $table x JOIN sites s ON s.user_id = x.user_id WHERE " . implode(' AND ', $where), $p, 'x.id DESC', 48);
    if ($type !== 'dates') $list = with_images($list, $type === 'oeuvres' ? 'artwork_id' : 'post_id');
    admin('Contenus publiés', function () use ($type, $list, $total, $page, $size, $a) {
        echo '<nav class="tabs" aria-label="Type de contenu">';
        foreach (CONTENTS as $k => [$l]) echo '<a href="?', h(http_build_query(array_filter(['type' => $k, 'artiste' => $a ?: null]))), '"', $k === $type ? ' aria-current="page"' : '', '>', $l, '</a>';
        echo '</nav><form method="get" class="filters"><input type="hidden" name="type" value="', $type, '">', $a ? '<input type="hidden" name="artiste" value="' . $a . '">' : '', '<div class="field"><label for="q">Rechercher</label><input id="q" type="search" name="q" value="', h(get('q')), '" placeholder="Titre, texte ou artiste"></div><div class="field"><label for="etat">Afficher</label><select id="etat" name="etat" data-auto><option value="">Tout</option><option value="retires"', get('etat') === 'retires' ? ' selected' : '', '>Retirés par la modération</option></select></div><button class="btn ghost">Filtrer</button>', $a ? '<a href="?type=' . $type . '">Tous les artistes</a>' : '', '</form>';
        if (!$list) { echo '<p class="empty">Aucun contenu ne correspond.</p>'; return; }
        echo '<ul class="mod">';
        foreach ($list as $x) {
            $href = site_url($x) . match ($type) { 'oeuvres' => work_path($x), 'actualites' => "/actualites/{$x['id']}", default => '' };
            echo '<li', $x['blocked'] ? ' class="off"' : '', '>', !empty($x['images']) ? '<a href="' . h($x['images'][0]['large']) . '" class="row-pic" title="Voir en grand">' . img($x['images'][0], $x['title']) . '</a>' : '', '<div><a href="', h($href), '"><strong>', h($x['title']), '</strong></a><p><a href="/admin/sites/', $x['user_id'], '">', h($x['artist']), '</a></p>';
            if ($type !== 'oeuvres') echo '<p class="fine">', h(cut($type === 'dates' ? join_([days($x['starts'], $x['ends']), $x['venue'], $x['description']]) : $x['body'], 180)), '</p>';
            echo '<p>', $x['blocked'] ? tag('Retiré', 'bad') . ' ' : '', !$x['published'] || !($x['visible'] ?? 1) ? tag('Non public') : '', '</p>', $x['blocked'] ? action('remettre', 'Remettre', ['id' => $x['id']]) : action('retirer', 'Retirer', ['id' => $x['id']], "Retirer « {$x['title']} » du public ? L'artiste sera prévenu par e-mail.", 'link danger'), '</div></li>';
        }
        echo '</ul>';
        pager($total, $page, $size);
    });
}

function admin_reports(): never {
    $u = require_perm('signalements');
    if (doing('clore')) {
        run('UPDATE reports SET closed_at = NOW(), closed_by = ?, note = ? WHERE id = ? AND closed_at IS NULL', [$u['email'], (new Form('clore'))->area('note', 2000), (int) $_POST['id']]);
        audit('signalement-clos', '#' . (int) $_POST['id']);
        flash('Signalement classé.');
        redirect('/admin/signalements');
    }
    if (doing('rouvrir')) { run("UPDATE reports SET closed_at = NULL, closed_by = '' WHERE id = ?", [(int) $_POST['id']]); audit('signalement-rouvert', '#' . (int) $_POST['id']); redirect('/admin/signalements'); }
    $closed = get('etat') === 'classes';
    [$list, $total, $page, $size] = paged('SELECT r.*, s.name, s.slug, s.suspended', 'FROM reports r JOIN sites s ON s.user_id = r.user_id WHERE r.closed_at IS ' . ($closed ? 'NOT NULL' : 'NULL'), [], $closed ? 'r.closed_at DESC' : 'r.id', 30);
    admin('Signalements', function () use ($list, $total, $page, $size, $closed) {
        echo '<nav class="tabs" aria-label="État"><a href="/admin/signalements"', $closed ? '' : ' aria-current="page"', '>À traiter</a><a href="?etat=classes"', $closed ? ' aria-current="page"' : '', '>Classés</a></nav>';
        if (!$list) echo '<p class="empty">', $closed ? 'Aucun signalement classé.' : 'Aucun signalement en attente.', '</p>';
        elseif (!$closed) echo '<p class="lead">La loi demande de réagir vite à un contenu manifestement illicite. Regardez le contenu, retirez-le ou suspendez le site si besoin, puis classez en notant votre décision.</p>';
        foreach ($list as $r) {
            echo '<article class="box"><h2>', h($r['name']), $r['suspended'] ? ' ' . tag('Suspendu', 'bad') : '', '</h2><p class="fine">Reçu le ', h(stamp($r['created_at'])), ' de <a href="mailto:', h(rawurlencode($r['email'])), '">', h($r['email']), '</a></p><p class="pre">', h($r['reason']), '</p><p class="links"><a href="/', h($r['slug']), '">Voir le site</a><a href="/admin/contenus?artiste=', $r['user_id'], '">Retirer un contenu</a><a href="/admin/sites/', $r['user_id'], '">Suspendre le site</a></p>';
            if ($closed) echo '<p><strong>Classé le ', h(stamp($r['closed_at'])), '</strong> par ', h($r['closed_by']), $r['note'] ? ' : ' . h($r['note']) : '', '</p>', action('rouvrir', 'Rouvrir', ['id' => $r['id']]);
            else echo '<form method="post" class="form">', csrf(), '<input type="hidden" name="do" value="clore"><input type="hidden" name="id" value="', $r['id'], '"><div class="field"><label for="note-', $r['id'], '">Décision prise</label><textarea id="note-', $r['id'], '" name="note" rows="2" maxlength="2000" required></textarea></div><button class="btn small">Classer</button></form>';
            echo '</article>';
        }
        pager($total, $page, $size);
    });
}

function admin_agenda(): never {
    require_perm('agenda');
    require_once __DIR__ . '/espace.php';
    $f = new Form('date');
    if (event_form($f, null)) { audit('agenda-ajout', $f->raw('title')); flash('Date ajoutée à l\'agenda.'); redirect('/admin/agenda'); }
    if (doing('supprimer')) { run('DELETE FROM events WHERE id = ? AND user_id IS NULL', [(int) $_POST['id']]); audit('agenda-suppression', '#' . (int) $_POST['id']); flash('Date supprimée.'); redirect('/admin/agenda'); }
    admin('Agenda', function () use ($f) {
        $list = rows('SELECT *, ends < CURDATE() AS past FROM events WHERE user_id IS NULL ORDER BY past, starts DESC LIMIT 100');
        echo '<p class="lead">Les dates de l\'association, affichées dans l\'agenda commun avec celles des artistes.</p><div class="two">';
        event_fields($f);
        if (!$list) echo '<p class="empty">Aucune date de l\'association.</p>';
        else {
            echo '<ul class="rows">';
            foreach ($list as $e) echo '<li><div class="grow"><strong>', h($e['title']), '</strong><p>', h(days($e['starts'], $e['ends'])), '</p><small>', h(join_([event_kind($e['kind']), $e['venue'], $e['city'], $e['past'] ? 'passé' : ''])), '</small></div>', action('supprimer', 'Supprimer', ['id' => $e['id']], "Supprimer « {$e['title']} » ?", 'link danger'), '</li>';
            echo '</ul>';
        }
        echo '</div>';
    }, '<a href="/agenda">Voir l\'agenda public</a>');
}

function admin_shows(): never {
    require_perm('expositions');
    admin('Expositions', function () {
        $list = rows('SELECT c.*, (SELECT COUNT(*) FROM collective_works w WHERE w.collective_id = c.id) AS n FROM collectives c ORDER BY c.id DESC');
        echo '<p class="lead">Une exposition en ligne réunit des œuvres choisies sur les sites des adhérents.</p>', $list ? '<ul class="rows">' : '<p class="empty">Aucune exposition pour l\'instant.</p>';
        foreach ($list as $c) echo '<li><div class="grow"><a href="/admin/expositions/', $c['id'], '"><strong>', h($c['title']), '</strong></a><p>', plural((int) $c['n'], 'œuvre'), '</p></div>', $c['published'] ? tag('Ouverte', 'good') . '<a href="/expositions/' . h($c['slug']) . '">Voir</a>' : tag('Brouillon'), '</li>';
        echo $list ? '</ul>' : '';
    }, '<a class="btn small" href="/admin/expositions/nouvelle">Composer une exposition</a>');
}
function admin_show(string $ref): never {
    require_perm('expositions');
    $c = $ref === 'nouvelle' ? null : (row('SELECT * FROM collectives WHERE id = ?', [(int) $ref]) ?? not_found());
    if (doing('supprimer') && $c) { run('DELETE FROM collectives WHERE id = ?', [$c['id']]); audit('exposition-supprimee', $c['title']); flash('Exposition supprimée.'); redirect('/admin/expositions'); }
    $all = public_works();
    $f = new Form('exposition');
    if ($f->posted()) {
        $title = $f->text('title', 120, "Donnez un titre à l'exposition.");
        $slug = slugify($title);
        if ($title && !$slug) $f->errors['title'] = 'Le titre doit contenir au moins une lettre ou un chiffre.';
        $v = [$title, $f->area('intro', 4000), $f->choice('theme', THEMES, 'Choisissez un thème.'), $f->has('published')];
        $ok = array_flip(array_map('intval', array_column($all, 'id')));
        $ids = array_slice(array_values(array_unique(array_filter(array_map('intval', explode(',', $f->raw('works'))), fn($n) => isset($ok[$n])))), 0, 200);
        if (!$ids) $f->errors['works'] = 'Choisissez au moins une œuvre.';
        if ($f->valid()) {
            try {
                tx(function () use ($c, $v, $slug, $ids) {
                    // L'adresse ne change plus après la création : les liens déjà partagés restent valables.
                    if ($c) { run('UPDATE collectives SET title = ?, intro = ?, theme = ?, published = ? WHERE id = ?', [...$v, $c['id']]); $id = (int) $c['id']; }
                    else { run('INSERT INTO collectives (title, intro, theme, published, slug) VALUES (?, ?, ?, ?, ?)', [...$v, $slug]); $id = last_id(); }
                    run('DELETE FROM collective_works WHERE collective_id = ?', [$id]);
                    foreach ($ids as $n => $w) run('INSERT INTO collective_works (collective_id, artwork_id, position) VALUES (?, ?, ?)', [$id, $w, $n + 1]);
                });
                audit($c ? 'exposition-modifiee' : 'exposition-creee', $title);
                flash('Exposition enregistrée.');
                redirect('/admin/expositions');
            } catch (PDOException $e) { if (duplicate($e) !== 'collectives_slug') throw $e; $f->fail('Une exposition porte déjà ce titre.', 'title'); }
        }
    }
    admin($c['title'] ?? 'Nouvelle exposition', function () use ($f, $c, $all) {
        $chosen = $c ? array_column(rows('SELECT artwork_id FROM collective_works WHERE collective_id = ? ORDER BY position', [$c['id']]), 'artwork_id') : [];
        $o = [];
        foreach (THEMES as $k => $x) { $l = theme_look($k); $o[$k] = "$k (" . mb_strtolower(LAYOUTS[$l['layout']][0]) . ', ' . mb_strtolower(PALETTES[$l['palette']][0]) . ')'; }
        $f->open();
        echo '<div class="two"><div class="col">';
        $f->field('Titre', 'title', ['required' => true, 'maxlength' => 120, 'value' => $c['title'] ?? '']);
        $f->field('Thème', 'theme', ['as' => 'select', 'options' => $o, 'value' => $c['theme'] ?? 'Cimaise']);
        $f->check('Ouvrir au public', 'published', (bool) ($c['published'] ?? false));
        echo '</div>';
        $f->field('Texte de présentation', 'intro', ['as' => 'textarea', 'rows' => 7, 'maxlength' => 4000, 'value' => $c['intro'] ?? '']);
        $items = array_map(fn($w) => ['id' => (int) $w['id'], 'title' => $w['title'], 'artist' => $w['artist'], 'src' => $w['images'][0]['src'] ?? ''], $all);
        // Des données, pas du code : le navigateur ne les exécute jamais. Les chevrons sont échappés.
        echo '</div><div class="chooser" data-chooser><script type="application/json">', json_encode($items, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), '</script><input type="hidden" name="works" value="', h($f->value('works', implode(',', $chosen))), '"><div><p class="label">Dans l\'exposition (<span data-count>0</span>)</p><p class="empty" data-none>Choisissez des œuvres dans la liste.</p><ol class="rows"></ol>';
        $f->err('works');
        echo '</div><div><div class="field"><label for="find">Œuvres des adhérents</label><input id="find" type="search" placeholder="Titre ou artiste"></div><ul class="pickable"></ul><p data-more></p></div></div>';
        $f->status(); $f->submit('Enregistrer');
        echo '</form>', $c ? '<div class="danger-zone">' . action('supprimer', 'Supprimer cette exposition', [], "Supprimer « {$c['title']} » ? Les œuvres restent sur les sites des artistes.", 'link danger') . '</div>' : '';
    });
}

function admin_certificates(): never {
    require_perm('certificats');
    if (doing('annuler')) {
        $c = row('SELECT code, title, user_id FROM certificates WHERE id = ? AND revoked_at IS NULL', [(int) $_POST['id']]);
        if ($c) {
            run("UPDATE certificates SET revoked_at = NOW(), revoked_by = 'equipe' WHERE code = ?", [$c['code']]);
            audit('certificat-annule', $c['code'], "Par l'équipe");
            write_artist((int) $c['user_id'], 'Un de vos certificats a été annulé', "L'association a annulé le certificat {$c['code']}, « {$c['title']} ». La page de vérification l'indique désormais.");
            flash("Certificat {$c['code']} annulé.");
        }
        redirect('/admin/certificats');
    }
    $where = ['1 = 1']; $p = [];
    if (($q = get('q')) !== '') { $where[] = '(c.code = ? OR c.title LIKE ? OR c.artist LIKE ? OR s.name LIKE ?)'; array_push($p, read_code($q), like($q), like($q), like($q)); }
    if (get('etat') === 'annules') $where[] = 'c.revoked_at IS NOT NULL';
    [$list, $total, $page, $size] = paged('SELECT c.*, s.name', 'FROM certificates c JOIN sites s ON s.user_id = c.user_id WHERE ' . implode(' AND ', $where), $p, 'c.id DESC');
    admin('Certificats', function () use ($list, $total, $page, $size) {
        echo "<p class=\"lead\">Les certificats émis par les artistes. L'association peut en annuler un en cas de fraude ; elle n'en établit pas.</p>";
        search_bar('Numéro, titre ou artiste', ['' => 'Tous', 'annules' => 'Annulés']);
        if (!$list) { echo '<p class="empty">Aucun certificat ne correspond.</p>'; return; }
        echo '<div class="table"><table><thead><tr><th>Numéro</th><th>Œuvre</th><th>Artiste</th><th>Émis le</th><th></th></tr></thead><tbody>';
        foreach ($list as $c) echo '<tr><td><a href="/certificat/', $c['code'], '">', $c['code'], '</a></td><td>', h($c['title']), '<small>', h($c['edition'] ?: 'Pièce unique'), '</small></td><td><a href="/admin/sites/', $c['user_id'], '">', h($c['artist']), '</a></td><td>', h(day($c['issued'])), '</td><td>', $c['revoked_at'] ? tag($c['revoked_by'] === 'equipe' ? "Annulé par l'équipe" : 'Annulé', 'bad') : action('annuler', 'Annuler', ['id' => $c['id']], "Annuler définitivement le certificat {$c['code']} ?", 'link danger'), '</td></tr>';
        echo '</tbody></table></div>';
        pager($total, $page, $size);
    });
}
