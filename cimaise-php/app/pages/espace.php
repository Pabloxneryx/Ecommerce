<?php
declare(strict_types=1);

const SPACE_NAV = ['/espace' => 'Œuvres', '/espace/site' => 'Apparence et textes', '/espace/actualites' => 'Actualités', '/espace/agenda' => 'Agenda', '/espace/parcours' => 'Parcours', '/espace/messages' => 'Messages', '/espace/statistiques' => 'Statistiques',
    '/espace/imprimer' => 'Imprimer', '/espace/certificats' => 'Certificats', '/espace/compte' => 'Compte', '/espace/securite' => 'Sécurité', '/espace/guide' => 'Aide'];
/** Cadre commun de l'espace artiste. */
function space(string $title, callable $body): never {
    $u = require_user();
    $s = own_site((int) $u['id']);
    if (doing('publier') && $s) {
        run('UPDATE sites SET published = ? WHERE user_id = ?', [($_POST['published'] ?? '') === '1', $u['id']]);
        audit(($_POST['published'] ?? '') === '1' ? 'site-en-ligne' : 'site-hors-ligne', $s['slug']);
        redirect($_SERVER['REQUEST_URI']);
    }
    page("$title · Mon espace", function () use ($u, $s, $body) {
        $path = '/' . trim((string) strtok($_SERVER['REQUEST_URI'], '?'), '/');
        echo '<div class="wrap page"><div class="space-head"><div>';
        if ($s) {
            $url = site_url($s);
            $until = val('SELECT paid_until FROM members WHERE user_id = ? AND paid_until < CURDATE()', [$u['id']]);
            echo '<p class="space-name">', h($s['name']), '</p>';
            if ($s['suspended']) echo '<p class="err">Votre site est suspendu par la modération.', $s['suspended_reason'] ? ' Motif : ' . h($s['suspended_reason']) : '', '</p>';
            elseif (!$s['active']) echo '<p class="err">Votre cotisation à ', h(asso()), " n'est plus à jour : votre site est masqué au public. Rien n'est effacé, il reviendra après votre renouvellement.</p>";
            elseif ($s['published']) echo '<p>En ligne : <a href="', h($url), '" target="_blank" rel="noopener">', h(bare($url)), '</a></p>';
            else echo '<p>Brouillon, visible par vous seul. <a href="/', h($s['slug']), '">Voir l\'aperçu</a></p>';
            if ($until && $s['active'] && !is_team($u)) echo '<p class="err">Cotisation terminée le ', h(day($until)), ' : renouvelez-la pour garder votre site en ligne.</p>';
            echo '</div><div class="space-acts">', action('publier', $s['published'] ? 'Mettre hors ligne' : 'Mettre en ligne', ['published' => $s['published'] ? '0' : '1'], '', $s['published'] ? 'btn ghost' : 'btn');
        } else echo '<p class="space-name">', h($u['name'] ?: $u['email']), '</p><p>Compte de l\'équipe, sans site d\'artiste.</p></div><div class="space-acts">';
        echo action('sortir', 'Se déconnecter', [], '', 'link', 'formaction="/deconnexion"'), '</div></div><div class="space-nav"><nav aria-label="Mon espace">';
        $n = (int) val('SELECT COUNT(*) FROM messages WHERE user_id = ? AND is_read = 0', [$u['id']]);
        foreach ($s ? SPACE_NAV : ['/espace/securite' => 'Sécurité'] as $k => $l) {
            $on = $path === $k || ($k === '/espace' && str_starts_with($path, '/espace/oeuvres')) || ($k === '/espace/actualites' && str_starts_with($path, $k));
            echo '<a href="', $k, '"', $on ? ' aria-current="page"' : '', '>', $l, $k === '/espace/messages' && $n ? "<b> $n<span class=\"sr-only\"> non lus</span></b>" : '', '</a>';
        }
        echo '</nav></div>', take_flash();
        $body();
        echo '</div>';
    }, ['noindex' => true]);
}

function space_works(): never {
    [$u] = require_artist();
    if (doing('deplacer')) {
        $id = (int) ($_POST['id'] ?? 0); $step = ($_POST['dir'] ?? '') === 'up' ? -1 : 1;
        tx(function () use ($u, $id, $step) {
            lock_user((int) $u['id']);
            $ids = array_map('intval', array_column(rows('SELECT id FROM artworks WHERE user_id = ? ORDER BY position, id', [$u['id']]), 'id'));
            $i = array_search($id, $ids, true);
            if ($i === false || !isset($ids[$i + $step])) return;
            [$ids[$i], $ids[$i + $step]] = [$ids[$i + $step], $ids[$i]];
            foreach ($ids as $n => $x) run('UPDATE artworks SET position = ? WHERE id = ? AND user_id = ?', [$n + 1, $x, $u['id']]);
        });
        redirect('/espace');
    }
    space('Œuvres', function () use ($u) {
        $works = works((int) $u['id'], true);
        $steps = [["Accrocher une première œuvre", '/espace/oeuvres/nouvelle', (bool) $works], ['Écrire votre biographie', '/espace/site', (bool) val("SELECT bio <> '' FROM sites WHERE user_id = ?", [$u['id']])], ['Mettre votre site en ligne', '/espace/guide', (bool) val('SELECT published FROM sites WHERE user_id = ?', [$u['id']])]];
        echo '<div class="head"><h1>Œuvres</h1><a class="btn" href="/espace/oeuvres/nouvelle">Ajouter une œuvre</a></div>';
        if (array_filter($steps, fn($x) => !$x[2])) {
            echo '<div class="steps"><strong>Pour commencer</strong> : <a href="/espace/guide">suivez le guide</a><ul>';
            foreach ($steps as [$l, $href, $done]) echo $done ? "<li class=\"done\"><span>$l<span class=\"sr-only\"> : fait</span></span></li>" : "<li><a href=\"$href\">$l</a></li>";
            echo '</ul></div>';
        }
        if (!$works) { echo '<p class="empty">Votre mur est vide. Une photo et un titre suffisent pour commencer.</p>'; return; }
        echo '<ol class="rows">';
        foreach ($works as $i => $w) {
            $l = "/espace/oeuvres/{$w['id']}";
            echo '<li><a href="', $l, '" class="row-pic" tabindex="-1" aria-hidden="true">', $w['images'] ? img($w['images'][0], '') : '', '</a><div class="grow"><a href="', $l, '"><strong>', h($w['title']), '</strong></a><p>', h(work_meta($w)), '</p><small>', h(join_([work_deal($w) ?: 'Disponible', !$w['visible'] ? 'masquée' : '', $w['blocked'] ? 'retirée par la modération' : ''])), '</small></div><form method="post" class="move">', csrf(), '<input type="hidden" name="do" value="deplacer"><input type="hidden" name="id" value="', $w['id'], '"><button name="dir" value="up"', $i ? '' : ' disabled', ' aria-label="', h("Monter {$w['title']}"), '">↑</button><button name="dir" value="down"', $i < count($works) - 1 ? '' : ' disabled', ' aria-label="', h("Descendre {$w['title']}"), '">↓</button></form></li>';
        }
        echo '</ol>';
    });
}
function space_guide(): never {
    $p = content('guide');
    space(fill($p['title']), function () use ($p) { echo '<div class="reading"><h1>', h(fill($p['title'])), '</h1>'; blocks_view($p['blocks']); echo '</div>'; });
}
function decimal(mixed $n): string { return $n === null ? '' : str_replace('.', ',', (string) (float) $n); }

function space_work(string $ref): never {
    [$u] = require_artist();
    $uid = (int) $u['id'];
    $w = $ref === 'nouvelle' ? null : (work($uid, (int) $ref, true) ?? not_found());
    if (doing('supprimer') && $w) {
        drop_images('i.user_id = ? AND i.artwork_id = ?', [$uid, $w['id']]);
        run('DELETE FROM artworks WHERE id = ? AND user_id = ?', [$w['id'], $uid]);
        flash("« {$w['title']} » est supprimée.");
        redirect('/espace');
    }
    $f = new Form('oeuvre');
    if ($f->posted()) {
        $v = ['title' => $f->text('title', 160, 'Donnez un titre (ou « Sans titre »).'), 'year' => $f->text('year', 20), 'technique' => $f->text('technique', 160),
            'height' => $f->number('height', 99999), 'width' => $f->number('width', 99999), 'depth' => $f->number('depth', 99999), 'series' => $f->text('series', 80), 'description' => $f->area('description', 4000)];
        foreach (['height', 'width', 'depth'] as $k) if ($v[$k] !== null) $v[$k] = (string) round($v[$k], 1);
        $price = $f->number('price', 10_000_000);
        $v += ['price_cents' => $price === null ? null : (int) round($price * 100), 'status' => $f->choice('status', STATUSES, 'Choisissez un état.'), 'visible' => $f->has('visible'), 'title_en' => $f->text('title_en', 160), 'technique_en' => $f->text('technique_en', 160), 'description_en' => $f->area('description_en', 4000), 'video_url' => $f->video()];
        $ids = $f->images(8);
        if (!$ids) $f->errors['images'] = 'Ajoutez au moins une image.';
        if ($f->valid()) {
            try {
                $id = tx(function () use ($uid, $w, $v, $ids) {
                    lock_user($uid); // Deux enregistrements simultanés ne se marchent pas dessus.
                    if ($w) {
                        $id = (int) $w['id'];
                        run('UPDATE artworks SET ' . implode(' = ?, ', array_keys($v)) . ' = ? WHERE id = ? AND user_id = ?', [...array_values($v), $id, $uid]);
                    } else {
                        $max = (int) setting('max_oeuvres');
                        $n = row('SELECT COUNT(*) AS n, COALESCE(MAX(position), 0) + 1 AS next FROM artworks WHERE user_id = ?', [$uid]);
                        if ($n['n'] >= $max) throw new DomainException("Votre site contient déjà $max œuvres, le maximum.");
                        run('INSERT INTO artworks (' . implode(', ', array_keys($v)) . ', user_id, position) VALUES (' . marks($v) . ', ?, ?)', [...array_values($v), $uid, $n['next']]);
                        $id = last_id();
                    }
                    if (!attach_images($uid, 'artwork_id', $id, $ids)) throw new DomainException('Les images ont expiré. Ajoutez-les à nouveau.');
                    return $id;
                });
                drop_detached($uid, 'artwork_id', $id, $ids);
                flash($w ? 'Modifications enregistrées.' : "« {$v['title']} » est accrochée.");
                redirect('/espace');
            } catch (DomainException $e) { $f->fail($e->getMessage()); }
        }
    }
    space($w ? 'Modifier une œuvre' : 'Nouvelle œuvre', function () use ($f, $w, $uid) {
        echo $w ? '<div class="head"><h1>' . h($w['title']) . '</h1><a class="btn ghost" href="/espace/certificats?oeuvre=' . $w['id'] . '">Établir un certificat</a></div>' : '<h1>Nouvelle œuvre</h1>';
        if ($w && $w['blocked']) echo '<p class="notice bad">Cette œuvre a été retirée par la modération : le public ne la voit plus. Écrivez à l\'association pour en discuter.</p>';
        $g = fn(string $k, string $d = '') => $w[$k] ?? $d;
        $f->open('two');
        echo '<div class="col">';
        image_picker($f, 'Images', $w['images'] ?? [], 8, "JPEG ou PNG, jusqu'à 8 vues. La première est l'image principale.");
        echo '</div><div class="col">';
        $f->field('Titre', 'title', ['required' => true, 'maxlength' => 160, 'value' => $g('title')]);
        echo '<div class="line">';
        $f->field('Technique', 'technique', ['maxlength' => 160, 'value' => $g('technique'), 'placeholder' => 'Huile sur toile']);
        $f->field('Année', 'year', ['maxlength' => 20, 'value' => $g('year'), 'class' => 'short']);
        echo '</div><div class="line">';
        foreach (['height' => 'Hauteur (cm)', 'width' => 'Largeur (cm)', 'depth' => 'Profondeur (cm)'] as $k => $l) $f->field($l, $k, ['inputmode' => 'decimal', 'value' => decimal($w[$k] ?? null)]);
        echo '</div>';
        $f->field('Série (facultatif)', 'series', ['maxlength' => 80, 'value' => $g('series'), 'list' => 'series', 'hint' => "Les œuvres d'une même série sont regroupées sur votre site."]);
        echo '<datalist id="series">';
        foreach (rows("SELECT DISTINCT series FROM artworks WHERE user_id = ? AND series <> '' ORDER BY series", [$uid]) as $s) echo '<option value="', h($s['series']), '">';
        echo '</datalist><div class="line">';
        $f->field('État', 'status', ['as' => 'select', 'options' => STATUSES, 'value' => $g('status', 'disponible')]);
        $f->field('Prix en euros (facultatif)', 'price', ['inputmode' => 'decimal', 'value' => isset($w['price_cents']) ? decimal($w['price_cents'] / 100) : '', 'hint' => "Affiché seulement si l'œuvre est disponible."]);
        echo '</div>';
        $f->field('Texte (facultatif)', 'description', ['as' => 'textarea', 'rows' => 6, 'maxlength' => 4000, 'value' => $g('description')]);
        $f->field('Vidéo (facultatif)', 'video_url', ['maxlength' => 300, 'value' => $g('video_url'), 'placeholder' => 'Lien YouTube ou Vimeo']);
        echo '<details class="tune"', $g('title_en') . $g('technique_en') . $g('description_en') ? ' open' : '', '><summary>Version anglaise</summary><div class="col"><p class="fine">Un champ vide affiche le texte français. La version anglaise s\'active dans Apparence et textes.</p>';
        $f->field('Titre en anglais', 'title_en', ['maxlength' => 160, 'value' => $g('title_en')]);
        $f->field('Technique en anglais', 'technique_en', ['maxlength' => 160, 'value' => $g('technique_en'), 'placeholder' => 'Oil on canvas']);
        $f->field('Texte en anglais', 'description_en', ['as' => 'textarea', 'rows' => 5, 'maxlength' => 4000, 'value' => $g('description_en')]);
        echo '</div></details>';
        $f->check('Montrer sur mon site', 'visible', (bool) ($w['visible'] ?? true));
        $f->status();
        $f->submit($w ? 'Enregistrer' : "Accrocher l'œuvre");
        echo '</div></form>';
        if ($w) echo '<div class="danger-zone">', action('supprimer', 'Supprimer cette œuvre', [], "Supprimer « {$w['title']} » et ses images ? Cette action est définitive.", 'link danger'), '</div>';
    });
}

function space_site(): never {
    [$u, $s] = require_artist();
    $uid = (int) $u['id'];
    $f = new Form('site');
    if ($f->posted()) {
        $v = ['name' => $f->text('name', 80, "Indiquez votre nom d'artiste."), 'slug' => strtolower($f->raw('slug')), 'discipline' => $f->raw('discipline'), 'city' => $f->text('city', 80), 'tagline' => $f->text('tagline', 160), 'bio' => $f->area('bio', 5000), 'statement' => $f->area('statement', 5000),
            'tagline_en' => $f->text('tagline_en', 160), 'bio_en' => $f->area('bio_en', 5000), 'statement_en' => $f->area('statement_en', 5000), 'video_url' => $f->video(), 'website' => $f->link('website'), 'english' => $f->has('english')];
        if ($e = slug_error($v['slug'])) { if ($v['slug'] !== $s['slug']) $f->errors['slug'] = $e; }
        if (!in_array($v['discipline'], DISCIPLINES, true)) $f->errors['discipline'] = 'Choisissez une discipline.';
        $v['instagram'] = (string) preg_replace(['~^(https?://)?(www\.)?instagram\.com/~i', '~^@~', '~[/?].*$~'], '', $f->raw('instagram'));
        if ($v['instagram'] !== '' && !preg_match('~^[\w.]{1,30}$~D', $v['instagram'])) $f->errors['instagram'] = 'Identifiant invalide.';
        foreach (LOOK_KEYS as $k => $o) { $v[$k] = $f->raw($k); if (!isset($o[$v[$k]])) $f->error = 'Choix de mise en page invalide.'; }
        $photo = $f->images(1)[0] ?? null;
        if ($f->valid() && $v['slug'] !== $s['slug'] && !slug_free($v['slug'], $uid)) $f->fail('Cette adresse est déjà prise.', 'slug');
        if ($f->valid()) {
            $v['portrait_id'] = $photo && val('SELECT 1 FROM images WHERE id = ? AND user_id = ? AND artwork_id IS NULL AND post_id IS NULL', [$photo, $uid]) ? $photo : null;
            $moved = $v['slug'] !== $s['slug'];
            try {
                tx(function () use ($v, $uid, $s, $moved) {
                    if ($moved) change_slug($s, $v['slug']);
                    run('UPDATE sites SET ' . implode(' = ?, ', array_keys($v)) . ' = ? WHERE user_id = ?', [...array_values($v), $uid]);
                });
                if ($s['portrait_id'] && $s['portrait_id'] !== $v['portrait_id']) drop_images('i.id = ? AND i.user_id = ? AND i.artwork_id IS NULL AND i.post_id IS NULL', [$s['portrait_id'], $uid]);
                flash('Modifications enregistrées.');
                redirect('/espace/site');
            } catch (PDOException $e) { if (duplicate($e) !== 'sites_slug') throw $e; $f->fail('Cette adresse est déjà prise.', 'slug'); }
        }
    }
    space('Apparence et textes', function () use ($f, $s, $uid) {
        $works = array_slice(works($uid), 0, 8);
        $look = array_combine(array_keys(LOOK_KEYS), array_map(fn($k) => $f->value($k, $s[$k]) ?: $s[$k], array_keys(LOOK_KEYS)));
        foreach (LOOK_KEYS as $k => $o) if (!isset($o[$look[$k]])) $look[$k] = array_key_first($o);
        $addr = $s['subdomain'] && config('base') ? '*.' . config('base') : bare(url('/*'));
        echo '<h1>Apparence et textes</h1>';
        $f->open('editor', 'data-look');
        echo '<div class="col">';
        look_picker($look, $works);
        $f->field("Nom d'artiste", 'name', ['required' => true, 'maxlength' => 80, 'value' => $s['name'], 'data' => ['apercu' => 'name']]);
        $f->field("Phrase d'accueil", 'tagline', ['maxlength' => 160, 'value' => $s['tagline'], 'hint' => 'Une phrase en haut de votre site.', 'data' => ['apercu' => 'tagline']]);
        echo '<div class="line">';
        $f->field('Discipline', 'discipline', ['as' => 'select', 'options' => array_combine(DISCIPLINES, DISCIPLINES), 'value' => $s['discipline'], 'data' => ['apercu' => 'discipline']]);
        $f->field('Ville', 'city', ['maxlength' => 80, 'value' => $s['city'], 'data' => ['apercu' => 'city']]);
        echo '</div>';
        $f->field('Adresse du site', 'slug', ['required' => true, 'maxlength' => 40, 'autocapitalize' => 'none', 'spellcheck' => 'false', 'value' => $s['slug'], 'hint' => str_replace('*', $f->value('slug', $s['slug']), $addr), 'data' => ['adresse' => $addr, 'avant' => $s['slug']]]);
        $f->field('Biographie', 'bio', ['as' => 'textarea', 'rows' => 6, 'maxlength' => 5000, 'value' => $s['bio']]);
        $f->field('Démarche', 'statement', ['as' => 'textarea', 'rows' => 6, 'maxlength' => 5000, 'value' => $s['statement']]);
        image_picker($f, "Portrait ou vue d'atelier", array_filter([portrait($s)]), 1, 'Affiché sur la page À propos.');
        echo '<div class="line">';
        $f->field('Autre site', 'website', ['maxlength' => 300, 'value' => $s['website'], 'placeholder' => 'exemple.fr']);
        $f->field('Instagram', 'instagram', ['maxlength' => 80, 'value' => $s['instagram'], 'placeholder' => '@votrenom']);
        echo '</div>';
        $f->field('Vidéo de présentation (facultatif)', 'video_url', ['maxlength' => 300, 'value' => $s['video_url'], 'placeholder' => 'Lien YouTube ou Vimeo', 'hint' => "Visite d'atelier, entretien. Affichée sur la page À propos."]);
        echo '<details class="tune"', $s['english'] ? ' open' : '', '><summary>Version anglaise</summary><div class="col">';
        $f->check("Proposer mon site en anglais. Les menus sont traduits ; un texte laissé vide s'affiche en français.", 'english', (bool) $s['english']);
        $f->field("Phrase d'accueil en anglais", 'tagline_en', ['maxlength' => 160, 'value' => $s['tagline_en']]);
        $f->field('Biographie en anglais', 'bio_en', ['as' => 'textarea', 'rows' => 5, 'maxlength' => 5000, 'value' => $s['bio_en']]);
        $f->field('Démarche en anglais', 'statement_en', ['as' => 'textarea', 'rows' => 5, 'maxlength' => 5000, 'value' => $s['statement_en']]);
        echo '</div></details><div class="save">';
        $f->status();
        $f->submit('Enregistrer');
        echo '</div></div><div class="editor-view"><p class="label">Aperçu</p><div class="preview" inert>';
        site_frame($look + $s, '', fn() => site_home($look + $s, $works, ''));
        echo '</div></div></form>';
    });
}

function space_posts(): never {
    [$u] = require_artist();
    space('Actualités', function () use ($u) {
        $posts = posts((int) $u['id'], true);
        $n = (int) val('SELECT COUNT(*) FROM followers WHERE user_id = ? AND confirmed = 1', [$u['id']]);
        echo '<div class="head"><h1>Actualités</h1><a class="btn" href="/espace/actualites/nouvelle">Écrire une actualité</a></div><p>', !can_mail() ? "L'abonnement par e-mail n'est pas encore activé sur la plateforme." : ($n ? plural($n, 'personne suit', 'personnes suivent') . ' vos actualités par e-mail.' : 'Personne ne vous suit encore par e-mail. Le formulaire est sur vos pages À propos et Actualités.'), '</p>';
        if (!$posts) echo "<p class=\"empty\">Une photo d'atelier, une œuvre en cours, une rencontre : la page Actualités apparaît sur votre site dès la première publication.</p>";
        echo '<ul class="rows">';
        foreach ($posts as $p) echo '<li>', $p['images'] ? '<span class="row-pic">' . img($p['images'][0], '') . '</span>' : '', '<div class="grow"><a href="/espace/actualites/', $p['id'], '"><strong>', h($p['title']), '</strong></a><p>', h(join_([day($p['created_at']), !$p['visible'] ? 'masquée' : '', $p['blocked'] ? 'retirée par la modération' : '', $p['sent_at'] ? 'envoyée aux abonnés' : ''])), '</p></div></li>';
        echo '</ul>';
    });
}
function space_post(string $ref): never {
    [$u, $s] = require_artist();
    $uid = (int) $u['id'];
    $p = $ref === 'nouvelle' ? null : (with_images(rows('SELECT * FROM posts WHERE id = ? AND user_id = ?', [(int) $ref, $uid]), 'post_id')[0] ?? not_found());
    if (doing('supprimer') && $p) {
        drop_images('i.user_id = ? AND i.post_id = ?', [$uid, $p['id']]);
        run('DELETE FROM posts WHERE id = ? AND user_id = ?', [$p['id'], $uid]);
        redirect('/espace/actualites');
    }
    $n = (int) val('SELECT COUNT(*) FROM followers WHERE user_id = ? AND confirmed = 1', [$uid]);
    $f = new Form('actualite');
    if ($f->posted()) {
        $v = ['title' => $f->text('title', 160, 'Donnez un titre.'), 'body' => $f->area('body', 10000), 'video_url' => $f->video(), 'visible' => $f->has('visible')];
        $ids = $f->images(6);
        $notify = $f->has('notify') && can_mail();
        if ($notify && !$v['visible']) $f->errors['notify'] = "Pour l'envoyer, montrez aussi l'actualité sur votre site.";
        elseif ($notify && (!$s['published'] || $s['suspended'] || !$s['active'] || ($p['blocked'] ?? 0))) $f->errors['notify'] = "Mettez d'abord votre site en ligne : le message contient un lien vers cette actualité.";
        if ($f->valid()) {
            try {
                $id = tx(function () use ($uid, $p, $v, $ids) {
                    lock_user($uid);
                    if ($p) { $id = (int) $p['id']; run('UPDATE posts SET title = ?, body = ?, video_url = ?, visible = ? WHERE id = ? AND user_id = ?', [...array_values($v), $id, $uid]); }
                    else {
                        if ((int) val('SELECT COUNT(*) FROM posts WHERE user_id = ?', [$uid]) >= 200) throw new DomainException('Vous avez déjà 200 actualités, le maximum.');
                        run('INSERT INTO posts (title, body, video_url, visible, user_id) VALUES (?, ?, ?, ?, ?)', [...array_values($v), $uid]);
                        $id = last_id();
                    }
                    attach_images($uid, 'post_id', $id, $ids);
                    return $id;
                });
                drop_detached($uid, 'post_id', $id, $ids);
                // L'envoi est réservé avant de partir : un double clic n'envoie pas deux fois.
                if ($notify && run('UPDATE posts SET sent_at = NOW() WHERE id = ? AND sent_at IS NULL', [$id])->rowCount() === 1) {
                    foreach (rows('SELECT email, token FROM followers WHERE user_id = ? AND confirmed = 1', [$uid]) as $x)
                        queue_mail('actualite', $x['email'], "{$s['name']} : {$v['title']}", "{$v['title']}\n\n{$v['body']}\n\n" . site_url($s) . "/actualites/$id\n\n--\nVous suivez {$s['name']} sur " . setting('nom') . '. Se désinscrire : ' . url("/suivre?jeton={$x['token']}&fin=1"),
                            ['List-Unsubscribe' => '<' . url('/desabonnement?jeton=' . $x['token']) . '>', 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click']);
                    later(fn() => flush_mails(20));
                    flash('Actualité enregistrée. L\'envoi aux abonnés a commencé ; il peut s\'étaler sur quelques heures.');
                } else flash('Actualité enregistrée.');
                redirect('/espace/actualites');
            } catch (DomainException $e) { $f->fail($e->getMessage()); }
        }
    }
    space('Actualité', function () use ($f, $p, $n) {
        echo '<h1>', h($p['title'] ?? 'Nouvelle actualité'), '</h1>';
        $f->open('two');
        echo '<div class="col">';
        $f->field('Titre', 'title', ['required' => true, 'maxlength' => 160, 'value' => $p['title'] ?? '']);
        $f->field('Texte', 'body', ['as' => 'textarea', 'rows' => 12, 'maxlength' => 10000, 'value' => $p['body'] ?? '']);
        echo '</div><div class="col">';
        image_picker($f, 'Images', $p['images'] ?? [], 6, "Jusqu'à 6 images. Facultatif.");
        $f->field('Vidéo (facultatif)', 'video_url', ['maxlength' => 300, 'value' => $p['video_url'] ?? '', 'placeholder' => 'Lien YouTube ou Vimeo']);
        $f->check('Montrer sur mon site', 'visible', (bool) ($p['visible'] ?? true));
        if ($p && $p['sent_at']) echo '<p>Envoyée aux abonnés le ', h(day($p['sent_at'])), '.</p>';
        elseif (can_mail() && $n) $f->check("Envoyer par e-mail à mes " . plural($n, 'abonné') . ". Une seule fois, à l'enregistrement.", 'notify', false);
        $f->status();
        $f->submit($p ? 'Enregistrer' : 'Publier');
        echo '</div></form>';
        if ($p) echo '<div class="danger-zone">', action('supprimer', 'Supprimer cette actualité', [], "Supprimer « {$p['title']} » ?", 'link danger'), '</div>';
    });
}

/** Formulaire d'une date, partagé avec l'agenda de l'association. */
function event_form(Form $f, ?int $owner): bool {
    if (!$f->posted()) return false;
    $v = ['kind' => $f->choice('kind', EVENT_KINDS, 'Choisissez un type.'), 'title' => $f->text('title', 160, 'Donnez un titre.'), 'starts' => $f->day('starts'), 'ends' => $f->raw('ends') !== '' ? $f->day('ends') : $f->raw('starts'),
        'hours' => $f->text('hours', 80), 'venue' => $f->text('venue', 160), 'city' => $f->text('city', 80), 'url' => $f->link('url'), 'description' => $f->area('description', 2000)];
    if (!isset($f->errors['starts']) && !isset($f->errors['ends']) && $v['ends'] < $v['starts']) $f->errors['ends'] = 'La fin précède le début.';
    if (!$f->valid()) return false;
    if ((int) val('SELECT COUNT(*) FROM events WHERE user_id <=> ?', [$owner]) >= 300) { $f->fail('Cet agenda compte déjà 300 dates, le maximum.'); return false; }
    run('INSERT INTO events (user_id, ' . implode(', ', array_keys($v)) . ') VALUES (?, ' . marks($v) . ')', [$owner, ...array_values($v)]);
    return true;
}
function event_fields(Form $f): void {
    $f->open();
    $f->field('Type', 'kind', ['as' => 'select', 'options' => EVENT_KINDS, 'value' => 'exposition']);
    $f->field('Titre', 'title', ['required' => true, 'maxlength' => 160]);
    echo '<div class="line">';
    $f->field('Début', 'starts', ['type' => 'date', 'required' => true]);
    $f->field('Fin', 'ends', ['type' => 'date', 'hint' => "Vide si c'est un seul jour."]);
    echo '</div>';
    $f->field('Horaires (facultatif)', 'hours', ['maxlength' => 80, 'placeholder' => 'De 14 h à 19 h']);
    echo '<div class="line">';
    $f->field('Lieu', 'venue', ['maxlength' => 160]);
    $f->field('Ville', 'city', ['maxlength' => 80]);
    echo '</div>';
    $f->field('Lien (facultatif)', 'url', ['maxlength' => 300]);
    $f->field('Précisions (facultatif)', 'description', ['as' => 'textarea', 'rows' => 3, 'maxlength' => 2000]);
    $f->status();
    $f->submit('Ajouter');
    echo '</form>';
}
function space_agenda(): never {
    [$u] = require_artist();
    $f = new Form('date');
    if (event_form($f, (int) $u['id'])) { flash('Date ajoutée.'); redirect('/espace/agenda'); }
    if (doing('supprimer')) { run('DELETE FROM events WHERE id = ? AND user_id = ?', [(int) $_POST['id'], $u['id']]); flash('Date supprimée.'); redirect('/espace/agenda'); }
    space('Agenda', function () use ($f, $u) {
        $events = events((int) $u['id'], true);
        echo "<h1>Agenda</h1><p class=\"lead\">Vos dates à venir s'affichent sur votre site et dans l'agenda commun. Elles disparaissent d'elles-mêmes une fois passées.</p><div class=\"two\">";
        event_fields($f);
        if (!$events) echo "<p class=\"empty\">Aucune date pour l'instant.</p>";
        else {
            echo '<ul class="rows">';
            foreach ($events as $e) echo '<li><div class="grow"><strong>', h($e['title']), '</strong><p>', h(days($e['starts'], $e['ends'])), '</p><small>', h(join_([event_kind($e['kind']), $e['venue'], $e['city'], $e['past'] ? 'passé' : '', $e['blocked'] ? 'retiré par la modération' : ''])), '</small></div>', action('supprimer', 'Supprimer', ['id' => $e['id']], "Supprimer « {$e['title']} » ?", 'link danger'), '</li>';
            echo '</ul>';
        }
        echo '</div>';
    });
}
function space_cv(): never {
    [$u] = require_artist();
    $f = new Form('exposition');
    if ($f->posted()) {
        $year = $f->raw('year');
        if (!ctype_digit($year) || $year < 1900 || $year > 2100) $f->errors['year'] = 'Année invalide.';
        $v = [$f->text('title', 160, "Indiquez le titre de l'exposition."), $f->text('venue', 160), $f->text('city', 80), $f->raw('kind') === 'personnelle' ? 'personnelle' : 'collective'];
        if ($f->valid() && (int) val('SELECT COUNT(*) FROM exhibitions WHERE user_id = ?', [$u['id']]) >= 200) $f->fail('Votre parcours compte déjà 200 expositions, le maximum.');
        if ($f->valid()) { run('INSERT INTO exhibitions (user_id, year, title, venue, city, kind) VALUES (?, ?, ?, ?, ?, ?)', [$u['id'], (int) $year, ...$v]); flash('Exposition ajoutée.'); redirect('/espace/parcours'); }
    }
    if (doing('supprimer')) { run('DELETE FROM exhibitions WHERE id = ? AND user_id = ?', [(int) $_POST['id'], $u['id']]); redirect('/espace/parcours'); }
    space('Parcours', function () use ($f, $u) {
        $shows = exhibitions((int) $u['id']);
        echo '<h1>Parcours</h1><p class="lead">Vos expositions passées et en cours, pour votre page À propos. Les dates à venir se saisissent dans Agenda.</p><div class="two">';
        $f->open();
        echo '<div class="line">';
        $f->field('Année', 'year', ['type' => 'number', 'min' => 1900, 'max' => 2100, 'required' => true, 'class' => 'short']);
        $f->field('Type', 'kind', ['as' => 'select', 'options' => ['collective' => 'Collective', 'personnelle' => 'Personnelle'], 'value' => 'collective']);
        echo '</div>';
        $f->field('Titre', 'title', ['required' => true, 'maxlength' => 160]);
        $f->field('Lieu', 'venue', ['maxlength' => 160]);
        $f->field('Ville', 'city', ['maxlength' => 80]);
        $f->status();
        $f->submit('Ajouter');
        echo '</form>';
        if (!$shows) echo '<p class="empty">Vos expositions apparaîtront sur votre page À propos, de la plus récente à la plus ancienne.</p>';
        else {
            echo '<ul class="rows">';
            foreach ($shows as $e) echo '<li><b>', $e['year'], '</b><div class="grow"><strong>', h($e['title']), '</strong><p>', h(join_([$e['venue'], $e['city']])), '</p><small>', h($e['kind']), '</small></div>', action('supprimer', 'Supprimer', ['id' => $e['id']], "Supprimer « {$e['title']} » ?", 'link danger'), '</li>';
            echo '</ul>';
        }
        echo '</div>';
    });
}
function space_messages(): never {
    [$u] = require_artist();
    if (doing('lu')) { run('UPDATE messages SET is_read = 1 - is_read WHERE id = ? AND user_id = ?', [(int) $_POST['id'], $u['id']]); redirect('/espace/messages'); }
    if (doing('supprimer')) { run('DELETE FROM messages WHERE id = ? AND user_id = ?', [(int) $_POST['id'], $u['id']]); redirect('/espace/messages'); }
    space('Messages', function () use ($u) {
        $list = rows('SELECT m.*, w.title FROM messages m LEFT JOIN artworks w ON w.id = m.artwork_id WHERE m.user_id = ? ORDER BY m.created_at DESC, m.id DESC LIMIT 200', [$u['id']]);
        echo '<h1>Messages</h1>';
        if (!$list) echo "<p class=\"empty\">Aucun message pour l'instant. Ils arrivent ici dès qu'un visiteur vous écrit depuis votre site.</p>";
        echo '<ul class="rows">';
        foreach ($list as $m) echo '<li class="', $m['is_read'] ? '' : 'unread', '"><div class="grow"><strong>', h($m['name']), '</strong> <small>', h(day($m['created_at'])), $m['is_read'] ? '' : ', non lu', '</small>', $m['artwork_id'] ? '<p>À propos de <a href="/espace/oeuvres/' . $m['artwork_id'] . '">' . h($m['title']) . '</a></p>' : '', '<p class="pre">', h($m['body']), '</p><p class="acts"><a href="mailto:', h(rawurlencode($m['email']) . '?subject=' . rawurlencode($m['title'] ? "« {$m['title']} »" : 'Votre message')), '">Répondre à ', h($m['email']), '</a></p></div>', action('lu', $m['is_read'] ? 'Marquer non lu' : 'Marquer lu', ['id' => $m['id']]), action('supprimer', 'Supprimer', ['id' => $m['id']], "Supprimer le message de {$m['name']} ?", 'link danger'), '</li>';
        echo '</ul>';
    });
}
function space_stats(): never {
    [$u, $s] = require_artist();
    space('Statistiques', function () use ($u, $s) {
        $days = views_by_day((int) $u['id']);
        $total = array_sum($days);
        $before = (int) val('SELECT COALESCE(SUM(hits), 0) FROM views WHERE user_id = ? AND day BETWEEN CURDATE() - INTERVAL 59 DAY AND CURDATE() - INTERVAL 30 DAY', [$u['id']]);
        echo '<h1>Statistiques</h1><p class="big"><strong>', nb($total), '</strong> ', $total > 1 ? 'pages vues' : 'page vue', ' en 30 jours', $before ? ', contre ' . nb($before) . ' les 30 jours précédents' : '', '</p>';
        if (!$total) echo "<p class=\"empty\">Pas encore de visite. Partagez l'adresse de votre site : les chiffres arrivent ici dès la première.</p>";
        else {
            visit_chart($days);
            $top = rows('SELECT w.id, w.title, SUM(v.hits) AS n FROM views v JOIN artworks w ON w.id = v.artwork_id WHERE v.user_id = ? AND v.day > CURDATE() - INTERVAL 30 DAY GROUP BY w.id, w.title ORDER BY n DESC, w.id LIMIT 10', [$u['id']]);
            $top = with_images($top, 'artwork_id');
            echo '<h2>Œuvres les plus vues</h2>', $top ? '' : "<p>Aucune fiche d'œuvre n'a encore été ouverte.</p>", '<ol class="rows ranks">';
            foreach ($top as $w) echo '<li><span class="row-pic small">', $w['images'] ? img($w['images'][0], '') : '', '</span><div class="grow"><a href="/espace/oeuvres/', $w['id'], '">', h($w['title']), '</a><span class="bar"', st('width:' . round($w['n'] / $top[0]['n'] * 100, 1) . '%'), '></span></div><b>', nb($w['n']), '</b></li>';
            echo '</ol>';
        }
        echo "<p class=\"fine\">Sont comptés l'accueil de votre site et les fiches d'œuvres. Une même personne compte une fois par page et par demi-heure. ", $s['subdomain'] ? '' : 'Vos propres visites, quand vous êtes connecté, ne comptent pas. ', "Aucun cookie n'est utilisé.</p>";
    });
}
function space_print(): never {
    [$u, $s] = require_artist();
    space('Imprimer', function () use ($u, $s) {
        $works = works((int) $u['id']); $url = site_url($s); ?>
<div class="no-print"><h1>Imprimer</h1><div class="two">
  <section><h2>Portfolio en PDF</h2><p>Un dossier A4 avec votre présentation, vos œuvres visibles et votre parcours.</p><?= $works ? '<a class="btn" href="/espace/portfolio" download>Télécharger mon portfolio</a>' : "<p class=\"empty\">Ajoutez d'abord une œuvre.</p>" ?></section>
  <section><h2>Cartels avec QR code</h2><p>Une étiquette par œuvre. Le QR code ouvre sa fiche sur votre site.</p>
    <?php if (!$s['published'] || !$s['active']): ?><p class="notice bad">Votre site n'est pas en ligne : les QR codes ne mèneront nulle part tant qu'il est masqué.</p><?php endif ?>
    <p>Si vous changez un jour l'<a href="/espace/site">adresse de votre site</a>, les QR codes déjà imprimés continueront de fonctionner.</p></section>
</div></div><?php
        if (!$works) return;
        $mark = '<img class="mark" src="/logo.png" alt="Atelier des Beaux-Arts">'; ?>
<div data-cartels>
<div class="no-print label-tools"><label class="check"><input type="checkbox" data-cartel="prix" checked> Prix ou état</label><label class="check"><input type="checkbox" data-cartel="site" checked> Étiquette de mon site</label><button type="button" class="btn" data-imprimer>Imprimer</button></div>
<div class="labels">
<div class="cartel" data-site><div><strong><?= h($s['name']) ?></strong><span><?= h(bare($url)) ?></span></div><span class="qr"><?= qr_svg($url) ?></span><?= $mark ?></div>
<?php foreach ($works as $w): ?>
<div class="cartel"><div><span><?= h($s['name']) ?></span><strong><?= h($w['title']) ?></strong><span><?= h(work_meta($w)) ?></span><?= ($d = work_deal($w)) ? '<span data-prix>' . h($d) . '</span>' : '' ?></div><span class="qr"><?= qr_svg($url . work_path($w)) ?></span><?= $mark ?><label class="check no-print"><input type="checkbox" checked data-choix> <span>Imprimer<span class="sr-only"> <?= h($w['title']) ?></span></span></label></div>
<?php endforeach ?></div></div><?php
    });
}
function space_portfolio(): never {
    [$u, $s] = require_artist();
    if (!allow("portfolio:{$u['id']}", 12, 60)) { http_response_code(429); message_page('Trop de demandes', 'Réessayez dans une heure.'); }
    portfolio($s);
}

function space_certificates(): never {
    [$u, $s] = require_artist();
    $uid = (int) $u['id'];
    if (doing('annuler')) {
        $c = row('SELECT code FROM certificates WHERE id = ? AND user_id = ? AND revoked_at IS NULL', [(int) $_POST['id'], $uid]);
        if ($c) { run("UPDATE certificates SET revoked_at = NOW(), revoked_by = 'artiste' WHERE code = ?", [$c['code']]); audit('certificat-annule', $c['code']); flash('Certificat annulé.'); }
        redirect('/espace/certificats');
    }
    $f = new Form('certificat');
    if ($f->posted()) {
        $w = work($uid, $f->id('work'), true);
        if (!$w) $f->errors['work'] = 'Choisissez une œuvre.';
        $v = ['artist' => $f->text('artist', 120, 'Indiquez votre nom.'), 'edition' => $f->text('edition', 40), 'signature' => $f->text('signature', 120), 'owner' => $f->text('owner', 120), 'place' => $f->text('place', 80, 'Indiquez le lieu.'), 'issued' => $f->day('issued')];
        if ($f->valid() && (!$s['active'] || $s['suspended'])) $f->fail('Vous pourrez établir de nouveaux certificats quand votre site sera de nouveau actif.');
        if ($f->valid()) {
            try {
                $code = tx(function () use ($uid, $w, $v) {
                    lock_user($uid);
                    if ((int) val('SELECT COUNT(*) FROM certificates WHERE user_id = ?', [$uid]) >= 2000) throw new DomainException('Vous avez déjà 2 000 certificats, le maximum.');
                    $e = $v['edition'];
                    foreach (rows('SELECT edition FROM certificates WHERE artwork_id = ? AND revoked_at IS NULL', [$w['id']]) as $c) {
                        if (mb_strtolower($c['edition']) === mb_strtolower($e)) throw new DomainException($e !== '' ? "+Cet exemplaire a déjà un certificat. Annulez-le d'abord pour le remplacer." : "+Cette œuvre a déjà un certificat. Annulez-le d'abord, ou indiquez un numéro d'exemplaire.");
                        if (($c['edition'] === '') !== ($e === '')) throw new DomainException($e !== '' ? '+Cette œuvre a déjà un certificat de pièce unique.' : "+D'autres exemplaires ont un certificat : indiquez le numéro de celui-ci.");
                    }
                    $code = new_cert_code();
                    $img = $w['images'] ? @file_get_contents(image_file($w['images'][0]['id'], 'm')) : false;
                    if ($img) store(cert_file($code), $img);
                    $v += ['code' => $code, 'user_id' => $uid, 'artwork_id' => $w['id'], 'title' => $w['title'], 'technique' => $w['technique'], 'size' => size_of($w), 'year' => $w['year'], 'has_image' => (bool) $img];
                    run('INSERT INTO certificates (' . implode(', ', array_keys($v)) . ') VALUES (' . marks($v) . ')', array_values($v));
                    return $code;
                });
                audit('certificat-emis', $code, $w['title']);
                flash('Certificat établi. Téléchargez-le, imprimez-le et signez-le à la main.');
                redirect('/espace/certificats');
            } catch (DomainException $e) { $m = $e->getMessage(); $m[0] === '+' ? $f->fail(substr($m, 1), 'edition') : $f->fail($m); }
        }
    }
    space("Certificats", function () use ($f, $uid, $s) {
        $works = rows('SELECT id, title, year FROM artworks WHERE user_id = ? ORDER BY position, id', [$uid]);
        $list = rows('SELECT * FROM certificates WHERE user_id = ? ORDER BY id DESC', [$uid]);
        echo "<h1>Certificats d'authenticité</h1><p class=\"lead\">Un document à remettre à l'acquéreur. Imprimez-le et signez-le à la main : c'est votre signature qui l'engage. Son QR code permet de vérifier qu'il vient bien de vous.</p><div class=\"two\">";
        if (!$works) echo '<p class="empty">Ajoutez d\'abord une œuvre. <a href="/espace/oeuvres/nouvelle">Ajouter une œuvre</a></p>';
        else {
            $f->open();
            $o = [];
            foreach ($works as $w) $o[$w['id']] = join_([$w['title'], $w['year']]);
            $f->field('Œuvre', 'work', ['as' => 'select', 'options' => $o, 'value' => get('oeuvre'), 'hint' => 'Vérifiez sa fiche avant : titre, technique, dimensions, année et image sont figés sur le certificat.']);
            $f->field("Numéro d'exemplaire", 'edition', ['maxlength' => 40, 'placeholder' => '3/30, EA 1/4', 'hint' => 'Pour un tirage ou une édition. Vide pour une pièce unique.']);
            $f->field('Votre nom', 'artist', ['required' => true, 'maxlength' => 120, 'value' => $s['name']]);
            $f->field('Emplacement de la signature (facultatif)', 'signature', ['maxlength' => 120, 'placeholder' => 'En bas à droite, datée au dos']);
            $f->field('Acquéreur (facultatif)', 'owner', ['maxlength' => 120, 'hint' => 'Avec son accord. Imprimé sur le certificat, jamais montré sur la page de vérification.']);
            echo '<div class="line">';
            $f->field('Fait à', 'place', ['required' => true, 'maxlength' => 80, 'value' => $s['city']]);
            $f->field('Le', 'issued', ['type' => 'date', 'required' => true, 'value' => date('Y-m-d')]);
            echo '</div>';
            $f->status();
            $f->submit('Établir le certificat');
            echo '</form>';
        }
        if (!$list) echo "<p class=\"empty\">Aucun certificat pour l'instant.</p>";
        else {
            echo '<ul class="rows">';
            foreach ($list as $c) echo '<li', $c['revoked_at'] ? ' class="revoked"' : '', '><div class="grow"><strong>', h($c['title']), '</strong><p>', h(join_([$c['edition'] !== '' ? "Exemplaire {$c['edition']}" : 'Pièce unique', $c['owner']])), '</p><small>', h(day($c['issued'])), ', nº <a href="/certificat/', $c['code'], '">', $c['code'], '</a>', $c['revoked_at'] ? ', annulé' : '', '</small></div>', $c['revoked_at'] ? '' : '<a href="/espace/certificats/' . $c['id'] . '" download>PDF</a>' . action('annuler', 'Annuler', ['id' => $c['id']], "Annuler le certificat de « {$c['title']} » ? La page de vérification l'indiquera à toute personne qui scanne le QR code. C'est définitif.", 'link danger'), '</li>';
            echo '</ul>';
        }
        echo '</div>';
    });
}
function space_certificate_pdf(string $id): never {
    [$u] = require_artist();
    certificate_pdf(row('SELECT * FROM certificates WHERE id = ? AND user_id = ? AND revoked_at IS NULL', [(int) $id, $u['id']]) ?? not_found());
}

function space_account(): never {
    [$u, $s] = require_artist();
    $del = new Form('effacer');
    if ($del->posted()) {
        if (!allow("confirmer:{$u['id']}", 8, 15)) $del->fail('Trop de tentatives. Réessayez dans quelques minutes.');
        elseif (!pw_check(posted_text('confirm'), $u['password_hash'])) $del->fail('Mot de passe incorrect.', 'confirm');
        elseif ($u['role'] === 'admin' && (int) val("SELECT COUNT(*) FROM users WHERE role = 'admin' AND disabled = 0") < 2) $del->fail("Vous êtes la seule personne qui administre le site. Nommez quelqu'un d'autre avant de partir.");
        else {
            audit('compte-efface', $u['email'], "Site {$s['slug']}, par son titulaire");
            end_session();
            delete_account((int) $u['id']);
            redirect('/');
        }
    }
    space('Compte', function () use ($u, $del) {
        $m = row('SELECT paid_until FROM members WHERE user_id = ?', [$u['id']]); ?>
<h1>Compte</h1><p>Connecté avec <?= h($u['email']) ?>.<?= $m ? ' Cotisation valable jusqu\'au ' . h(day($m['paid_until'])) . '.' : '' ?></p>
<div class="two">
<section><h2>Mot de passe et connexions</h2><p>Changer de mot de passe, ajouter un second code à la connexion, voir les appareils connectés.</p><p><a class="btn ghost" href="/espace/securite">Ouvrir la page Sécurité</a></p>
<h2>Récupérer mes données</h2><p>Une archive avec vos textes, vos images en grande taille, vos messages et vos certificats.</p><p><a class="btn ghost" href="/espace/export" download>Télécharger mes données</a></p></section>
<section><h2>Supprimer le compte</h2><p>Votre site, vos œuvres, vos images, vos messages et vos certificats seront effacés. C'est définitif. Les certificats déjà signés gardent leur valeur, mais leur QR code ne mènera plus à rien.</p><?php
        $del->open();
        $del->field('Mot de passe', 'confirm', ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password']);
        $del->status();
        $del->submit('Supprimer mon compte', 'btn red', 'data-confirm="Supprimer définitivement votre compte et tout son contenu ?"');
        echo '</form></section></div>';
    });
}
function space_export(): never {
    [$u] = require_artist();
    if (!allow("export:{$u['id']}", 5, 60)) { http_response_code(429); message_page('Trop de demandes', 'Réessayez dans une heure.'); }
    audit('export-donnees', $u['email']);
    export_account((int) $u['id']);
}

/** Mot de passe, double authentification, appareils connectés. Commun aux artistes et à l'équipe. */
function space_security(): never {
    $u = require_user();
    $uid = (int) $u['id']; $team = is_team($u);
    $pw = new Form('motdepasse'); $on = new Form('activer'); $off = new Form('desactiver');
    $codes = [];
    $slow = 'Trop de tentatives. Réessayez dans quelques minutes.';
    if ($pw->posted()) {
        $new = posted_text('password');
        if ($e = pw_error($new, $u['email'], $u['name'], $team)) $pw->errors['password'] = $e;
        if ($pw->valid()) {
            if (!allow("confirmer:$uid", 8, 15)) $pw->fail($slow);
            elseif (!pw_check(posted_text('current'), $u['password_hash'])) $pw->fail('Mot de passe incorrect.', 'current');
            else {
                run('UPDATE users SET password_hash = ? WHERE id = ?', [pw_hash($new), $uid]);
                kill_sessions($uid, (int) $u['sid']);
                audit('mot-de-passe-change', $u['email']);
                send_mail('securite', $u['email'], 'Votre mot de passe a changé', "Bonjour,\n\nLe mot de passe de votre compte " . setting('nom') . " vient d'être changé.\n\nSi ce n'est pas vous, demandez tout de suite un nouveau mot de passe : " . url('/mot-de-passe-oublie'));
                flash('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
                redirect('/espace/securite');
            }
        }
    }
    if (doing('preparer') && !$u['totp_on']) {
        // Ajouter un second facteur demande le mot de passe : une session volée ne peut pas verrouiller le compte.
        require_recent($u);
        run('UPDATE users SET totp_secret = ? WHERE id = ? AND totp_on = 0', [seal(totp_new()), $uid]);
        redirect('/espace/securite#double');
    }
    if ($on->posted() && !$u['totp_on'] && $u['totp_secret']) {
        if (!allow("code:$uid", 8, 15)) $on->fail($slow);
        elseif (!$step = totp_check(unseal($u['totp_secret']), (string) preg_replace('~\D~', '', $on->raw('code')))) $on->fail("Code incorrect. Vérifiez que l'heure de votre téléphone est réglée automatiquement.", 'code');
        else {
            run('UPDATE users SET totp_on = 1, totp_step = ? WHERE id = ?', [$step, $uid]);
            $codes = new_recovery_codes($uid);
            kill_sessions($uid, (int) $u['sid']);
            audit('double-authentification', $u['email'], 'Activée');
            send_mail('securite', $u['email'], 'Double authentification activée', "Bonjour,\n\nVotre compte demande désormais un second code à chaque connexion.\n\nSi ce n'est pas vous, écrivez tout de suite à l'association.");
        }
    }
    if ($off->posted() && $u['totp_on']) {
        if ($team) $off->fail("La double authentification est obligatoire pour l'équipe.");
        elseif (!allow("code:$uid", 8, 15)) $off->fail($slow);
        elseif (!pw_check(posted_text('current'), $u['password_hash'])) $off->fail('Mot de passe incorrect.', 'current');
        elseif (!second_factor($u, $off->raw('code'))) $off->fail('Code incorrect ou déjà utilisé.', 'code');
        else {
            run("UPDATE users SET totp_on = 0, totp_secret = '', totp_step = 0 WHERE id = ?", [$uid]);
            run('DELETE FROM recovery_codes WHERE user_id = ?', [$uid]);
            audit('double-authentification', $u['email'], 'Désactivée');
            flash('Double authentification désactivée.');
            redirect('/espace/securite');
        }
    }
    if (doing('codes') && $u['totp_on']) { require_recent($u); $codes = new_recovery_codes($uid); audit('codes-de-secours', $u['email'], 'Renouvelés'); }
    if (doing('fermer')) { run('DELETE FROM sessions WHERE id = ? AND user_id = ?', [(int) $_POST['id'], $uid]); redirect('/espace/securite'); }
    if (doing('fermer-tout')) { kill_sessions($uid, (int) $u['sid']); run('DELETE FROM devices WHERE user_id = ?', [$uid]); flash('Tous les autres appareils sont déconnectés.'); redirect('/espace/securite'); }

    space('Sécurité', function () use ($u, $uid, $team, $pw, $on, $off, $codes) {
        echo '<h1>Sécurité</h1>';
        if ($codes) {
            echo '<div class="codes"><h2>Vos codes de secours</h2><p>Chacun sert une fois, si vous perdez votre téléphone. Notez-les ou imprimez-les maintenant : ils ne seront plus affichés.</p><ul>';
            foreach ($codes as $c) echo '<li><code>', $c, '</code></li>';
            echo '</ul><p class="actions"><button type="button" class="btn ghost" data-imprimer>Imprimer</button> <a class="btn" href="', $team ? '/admin' : '/espace', '">C\'est noté</a></p></div>';
            return;
        }
        if ($team && !$u['totp_on']) echo '<p class="notice bad">Votre rôle donne accès aux données des adhérents : la double authentification est obligatoire pour ouvrir l\'administration.</p>';
        echo '<div class="two"><section id="double"><h2>Double authentification</h2>';
        if ($u['totp_on']) {
            $left = (int) val('SELECT COUNT(*) FROM recovery_codes WHERE user_id = ?', [$uid]);
            echo '<p><strong>Activée.</strong> Un code de votre téléphone est demandé à chaque connexion. Il vous reste ', plural($left, 'code'), ' de secours.</p>', action('codes', 'Créer de nouveaux codes de secours', [], 'Les anciens codes ne fonctionneront plus. Continuer ?', 'btn ghost small');
            if (!$team) {
                echo '<details class="tune"', $off->posted() ? ' open' : '', '><summary>Désactiver</summary>';
                $off->open();
                $off->field('Mot de passe', 'current', ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password']);
                $off->field("Code de l'application", 'code', ['required' => true, 'maxlength' => 12, 'autocomplete' => 'one-time-code']);
                $off->status();
                $off->submit('Désactiver', 'btn red');
                echo '</form></details>';
            }
        } elseif ($u['totp_secret'] && is_recent($u)) {
            $k = unseal($u['totp_secret']);
            $uri = 'otpauth://totp/' . rawurlencode(setting('nom') . ':' . $u['email']) . '?secret=' . $k . '&issuer=' . rawurlencode(setting('nom'));
            echo '<ol class="howto"><li>Ouvrez une application d\'authentification sur votre téléphone : Google Authenticator, Microsoft Authenticator, Aegis, 2FAS ou celle de votre gestionnaire de mots de passe.</li><li>Scannez ce code :<span class="qr big-qr">', qr_svg($uri), '</span><small>Ou saisissez la clé : <code>', trim(chunk_split($k, 4, ' ')), '</code></small></li><li>Recopiez le code à six chiffres affiché :';
            $on->open();
            $on->field('Code', 'code', ['required' => true, 'maxlength' => 7, 'inputmode' => 'numeric', 'autocomplete' => 'one-time-code']);
            $on->status();
            $on->submit('Activer');
            echo '</form></li></ol>';
        } else echo '<p>En plus du mot de passe, un code affiché par votre téléphone est demandé à la connexion. Même si quelqu\'un devine votre mot de passe, il reste dehors.</p>', action('preparer', 'Mettre en place', [], '', 'btn');
        echo '</section><section><h2>Mot de passe</h2>';
        $min = $team ? 14 : 10;
        $pw->open();
        echo '<input type="email" name="u" value="', h($u['email']), '" autocomplete="username" hidden>';
        $pw->field('Mot de passe actuel', 'current', ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password']);
        $pw->field('Nouveau mot de passe', 'password', ['type' => 'password', 'required' => true, 'minlength' => $min, 'maxlength' => 200, 'autocomplete' => 'new-password', 'hint' => "$min caractères au minimum."]);
        $pw->status();
        $pw->submit('Changer');
        echo '</form></section></div><h2>Appareils connectés</h2><ul class="rows">';
        $all = rows('SELECT id, ip, agent, last_at, created_at FROM sessions WHERE user_id = ? AND complete = 1 AND expires_at > NOW() ORDER BY last_at DESC', [$uid]);
        foreach ($all as $x) echo '<li><div class="grow"><strong>', h(device_name($x['agent'])), '</strong>', (int) $x['id'] === (int) $u['sid'] ? ' <span class="tag">cet appareil</span>' : '', '<p>Dernière activité le ', h(stamp($x['last_at'])), ', adresse ', h($x['ip']), '</p></div>', (int) $x['id'] === (int) $u['sid'] ? '' : action('fermer', 'Déconnecter', ['id' => $x['id']]), '</li>';
        echo '</ul>', count($all) > 1 ? '<p>' . action('fermer-tout', 'Déconnecter tous les autres appareils') . '</p>' : '';
    });
}
/** « Firefox sur Windows », d'après ce que déclare le navigateur. */
function device_name(string $a): string {
    $b = preg_match('~Edg/~', $a) ? 'Edge' : (preg_match('~OPR/~', $a) ? 'Opera' : (preg_match('~Firefox/~', $a) ? 'Firefox' : (preg_match('~Chrome/~', $a) ? 'Chrome' : (preg_match('~Safari/~', $a) ? 'Safari' : 'Navigateur inconnu'))));
    $o = preg_match('~iPhone|iPad~', $a) ? 'iPhone ou iPad' : (preg_match('~Android~', $a) ? 'Android' : (preg_match('~Windows~', $a) ? 'Windows' : (preg_match('~Mac OS~', $a) ? 'Mac' : (preg_match('~Linux~', $a) ? 'Linux' : ''))));
    return $o ? "$b sur $o" : $b;
}
