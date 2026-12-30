<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

const LEGAL_PAGES = ['conditions', 'confidentialite', 'mentions'];
const MENUS = ['' => 'Dans aucun menu', 'haut' => 'En haut du site', 'bas' => 'En bas du site', 'deux' => 'En haut et en bas'];
const MAX_BLOCKS = 80;
/** Champ sans lequel un bloc n'afficherait rien. */
const NEEDED = ['intro' => 'texte', 'titre' => 'titre', 'texte' => 'texte', 'image' => 'images', 'duo' => 'images', 'galerie' => 'images', 'bouton' => 'bouton', 'point' => 'titre', 'question' => 'titre', 'video' => 'video', 'bandeau' => 'titre', 'entete' => 'titre'];

function page_path(string $slug): string { return BUILT_IN[$slug][0] ?? "/$slug"; }
/** Les textes légaux engagent l'association : seul le rôle Administration les change. */
function may_edit(string $slug): bool { return can('pages') && (!in_array($slug, LEGAL_PAGES, true) || can('reglages')); }
function page_slug_error(string $s): ?string {
    if (!preg_match('~^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$~D', $s)) return '3 à 40 caractères : lettres sans accent, chiffres et tirets.';
    $taken = array_merge(array_map(fn($r) => explode('/', $r)[0], array_keys(ROUTES)), array_keys(BUILT_IN), ['nouvelle', 'legal', 'vues', 'index', 'installation']);
    return in_array($s, $taken, true) || file_exists(ROOT . "/public/$s") ? 'Cette adresse sert déjà au site.' : null;
}

/** Relit les blocs envoyés. Les erreurs vont dans $f->errors, sous « numéro-champ ». */
function read_blocks(Form $f, bool $home): array {
    $out = [];
    $sent = is_array($_POST['b'] ?? null) ? array_values($_POST['b']) : [];
    if (count($sent) > MAX_BLOCKS) $f->error = MAX_BLOCKS . ' blocs au maximum par page.';
    foreach (array_slice($sent, 0, MAX_BLOCKS) as $raw) {
        $type = is_array($raw) && is_string($raw['type'] ?? null) ? $raw['type'] : '';
        if (!isset(BLOCKS[$type]) || (!$home && in_array($type, ['entete', 'themes'], true))) continue;
        $i = count($out); $b = ['type' => $type];
        foreach (BLOCKS[$type][1] as $k => [, $kind, $max]) {
            $v = clean_text(is_string($raw[$k] ?? null) ? $raw[$k] : '');
            if ($kind === 'images') { $b[$k] = image_ids($v, $max); if ($b[$k]) $b[$k] = array_column(page_pics($b[$k]), 'id'); continue; }
            if ($kind !== 'riche') $v = trim((string) preg_replace('~\s+~u', ' ', $v));
            if (mb_strlen($v) > $max) $f->errors["$i-$k"] = "$max caractères au maximum.";
            if ($kind === 'cote' && $v !== 'droite') $v = 'gauche';
            if ($kind === 'video' && $v !== '' && !parse_video($v)) $f->errors["$i-$k"] = "Collez le lien d'une vidéo YouTube ou Vimeo.";
            if ($kind === 'lien') {
                $label = $b[str_replace('lien', 'bouton', $k)] ?? '';
                if ($v !== '' && !safe_link($v)) $f->errors["$i-$k"] = 'Lien invalide. Exemples : /agenda, https://exemple.fr, contact@exemple.fr';
                elseif ($v === '' && $label !== '') $f->errors["$i-$k"] = 'Où mène ce bouton ?';
            }
            $b[$k] = $v;
        }
        $need = NEEDED[$type] ?? '';
        if ($need && !$b[$need]) $f->errors["$i-$need"] = $need === 'images' ? 'Choisissez une image.' : 'Remplissez ce champ, ou supprimez le bloc.';
        $out[] = $b;
    }
    return $out;
}
function keep_version(array $p, string $by): void {
    run('INSERT INTO page_versions (slug, title, description, blocks, saved_at, saved_by) VALUES (?, ?, ?, ?, ?, ?)', [$p['slug'], $p['title'], $p['description'], json_blocks($p['blocks']), $p['updated_at'] ?? date('Y-m-d H:i:s'), $p['updated_by'] ?: $by]);
    // Les vingt dernières suffisent.
    $old = val('SELECT id FROM page_versions WHERE slug = ? ORDER BY id DESC LIMIT 1 OFFSET 20', [$p['slug']]);
    if ($old) run('DELETE FROM page_versions WHERE slug = ? AND id <= ?', [$p['slug'], $old]);
}
function json_blocks(array $b): string { return json_encode($b, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR); }

function admin_pages(): never {
    require_perm('pages');
    if (!pages_ready()) admin('Pages', fn() => print('<p class="notice bad">La base de données doit être mise à jour. Ouvrez <a href="/admin/systeme">État du système</a>.</p>'));
    admin('Pages', function () {
        $all = array_column(rows('SELECT slug, title, published, menu, updated_at, updated_by FROM pages ORDER BY position, id'), null, 'slug');
        $mine = array_diff_key($all, BUILT_IN);
        echo '<p class="lead">Chaque page est faite de blocs que vous modifiez, déplacez ou retirez. Les vingt versions précédentes sont gardées.</p><h2>Vos pages</h2>';
        echo $mine ? '<ul class="rows">' : '<p class="empty">Aucune page ajoutée. Présentation de l\'association, guide, partenaires : créez celles qui vous manquent.</p>';
        foreach ($mine as $s => $p) echo '<li><div class="grow"><a href="/admin/pages/', $s, '"><strong>', h($p['title']), '</strong></a><p>/', $s, ' · ', h(MENUS[$p['menu']] ?? ''), '</p></div>', $p['published'] ? tag('En ligne', 'good') : tag('Brouillon'), '<a href="/', $s, '">Voir</a></li>';
        echo $mine ? '</ul>' : '', '<h2>Pages du site</h2><ul class="rows">';
        foreach (BUILT_IN as $s => [$path]) {
            $p = content($s); $can = may_edit($s); $t = h($s === 'accueil' ? 'Accueil' : fill($p['title']));
            echo '<li><div class="grow">', $can ? "<a href=\"/admin/pages/$s\"><strong>$t</strong></a>" : "<strong>$t</strong>", '<p>', $path, isset($all[$s]) ? ' · modifiée le ' . h(stamp($all[$s]['updated_at'])) : '', '</p></div>', $can ? '' : tag('Rôle Administration'), '<a href="', $path, '">Voir</a></li>';
        }
        echo '</ul>';
    }, '<a class="btn small" href="/admin/pages/nouvelle">Créer une page</a>');
}

function admin_page(string $slug): never {
    $u = require_perm('pages');
    if (!pages_ready()) redirect('/admin/pages');
    $new = $slug === 'nouvelle'; $own = !isset(BUILT_IN[$slug]);
    if (!$new && !may_edit($slug)) denied();
    $p = $new ? ['slug' => '', 'title' => '', 'description' => '', 'blocks' => [['type' => 'intro'], ['type' => 'texte']], 'published' => 0, 'menu' => '', 'position' => 0, 'revision' => 0, 'updated_at' => null, 'updated_by' => ''] : (content($slug) ?? not_found());
    $here = "/admin/pages/$slug";

    if (!$new && (doing('supprimer') || doing('origine') || doing('restaurer'))) {
        if (doing('supprimer') && $own) {
            keep_version($p, $u['email']);
            run('DELETE FROM pages WHERE slug = ?', [$slug]);
            audit('page-supprimee', "/$slug", $p['title']);
            flash("La page « {$p['title']} » est supprimée."); redirect('/admin/pages');
        }
        if (doing('origine') && !$own && $p['revision']) {
            tx(function () use ($p, $slug, $u) { keep_version($p, $u['email']); run('DELETE FROM pages WHERE slug = ?', [$slug]); });
            audit('page-restauree', page_path($slug), "Texte d'origine");
            flash("Le texte d'origine est remis.");
        }
        if (doing('restaurer') && $v = row('SELECT * FROM page_versions WHERE id = ? AND slug = ?', [(int) posted_text('id'), $slug])) {
            tx(function () use ($p, $slug, $u, $v) {
                keep_version($p, $u['email']);
                write_page(['title' => $v['title'], 'description' => $v['description'], 'blocks' => json_decode($v['blocks'], true) ?: []] + $p, $slug, $u['email']);
            });
            audit('page-restauree', page_path($slug), 'Version du ' . $v['saved_at']);
            flash('La version choisie est remise. Celle qu\'elle remplace reste dans la liste.');
        }
        redirect($here);
    }

    $f = new Form('page');
    if ($f->posted()) {
        // PHP coupe les très longs formulaires : sans ce dernier champ, des blocs manqueraient.
        if ($f->raw('fin') !== '1') $f->error = 'Cette page est trop longue pour être envoyée entière. Rien n\'a été enregistré : répartissez-la sur deux pages.';
        $q = ['title' => $f->text('title', 120, 'Donnez un titre à la page.'), 'description' => $f->text('description', 300)] + $p;
        $q['blocks'] = read_blocks($f, $slug === 'accueil');
        if ($own) {
            $q['slug'] = strtolower($f->raw('slug')) ?: trim(substr(slugify($q['title']), 0, 40), '-');
            $q['menu'] = $f->choice('menu', MENUS, 'Choisissez un menu.');
            $q['position'] = max(0, min(999, (int) $f->raw('position')));
            $q['published'] = (int) $f->has('published');
            if ($q['slug'] !== $p['slug']) {
                if ($e = page_slug_error($q['slug'])) $f->errors['slug'] = $e;
                elseif (val('SELECT 1 FROM pages WHERE slug = ?', [$q['slug']]) || !slug_free($q['slug'])) $f->errors['slug'] = 'Cette adresse est déjà prise.';
            }
        }
        $ok = $f->valid();
        if ($ok && $f->has('apercu')) { content_page($q, ['noindex' => true]); }
        if ($ok && !$new && (int) $f->raw('revision') !== (int) $p['revision']) { $f->fail('Quelqu\'un a enregistré cette page pendant que vous l\'écriviez (' . $p['updated_by'] . '). Copiez votre texte, puis rechargez la page.'); $ok = false; }
        if ($ok) try {
            tx(function () use ($p, $q, $new, $own, $u, $slug) {
                if (!$new) { keep_version($p, $u['email']); if ($own && $q['slug'] !== $slug) run('UPDATE page_versions SET slug = ? WHERE slug = ?', [$q['slug'], $slug]); }
                write_page($q, $new ? '' : $slug, $u['email']);
            });
            audit($new ? 'page-creee' : 'page-modifiee', page_path($q['slug']), $q['title']);
            flash($q['published'] ? 'Page enregistrée. Elle est en ligne.' : 'Brouillon enregistré. Seule l\'équipe le voit.');
            redirect('/admin/pages/' . $q['slug']);
        } catch (PDOException $e) { duplicate($e) ?? throw $e; $f->fail('Cette adresse est déjà prise.', 'slug'); }
        catch (DomainException) { $f->fail('Quelqu\'un vient d\'enregistrer cette page. Copiez votre texte, puis rechargez.'); }
        if (http_response_code() === 200) http_response_code(422);
        $revision = $f->raw('revision'); $p = $q; $p['revision'] = $revision;
    }
    $name = $new ? 'Nouvelle page' : ($slug === 'accueil' ? 'Accueil' : fill(content($slug)['title']));
    admin($name, function () use ($f, $p, $new, $own, $slug) {
        echo '<p class="links"><a href="/admin/pages">Toutes les pages</a>', $new ? '' : '<a href="' . h(page_path($slug)) . '">Voir la page</a>', '</p>';
        if (!$own && BUILT_IN[$slug][1]) echo '<p>', h(BUILT_IN[$slug][1]), '</p>';
        echo '<noscript><p class="notice bad">Ajouter, déplacer ou retirer un bloc demande JavaScript.</p></noscript>';
        $f->open('page-form', 'data-page');
        $f->field($slug === 'accueil' ? 'Titre dans l\'onglet du navigateur' : 'Titre', 'title', ['required' => true, 'maxlength' => 120, 'value' => $p['title']]);
        if ($own) $f->field('Adresse', 'slug', ['maxlength' => 40, 'value' => $p['slug'], 'autocapitalize' => 'none', 'spellcheck' => 'false', 'hint' => $new ? 'Vide : elle est tirée du titre. Par exemple ' . bare(url('/presentation')) : 'Si vous la changez, les liens déjà partagés ne marcheront plus.']);
        echo '<div><h2>Contenu</h2><div class="blocks" data-blocs>';
        foreach ($p['blocks'] as $i => $b) if (isset(BLOCKS[$b['type'] ?? ''])) block_form((string) $i, $b, $f->errors, $new || (bool) preg_grep("~^$i-~", array_keys($f->errors)));
        echo '</div><div class="adder" data-ajout><p class="label">Ajouter un bloc</p><div class="acts">';
        $types = array_filter(BLOCKS, fn($k) => $slug === 'accueil' || !in_array($k, ['entete', 'themes'], true), ARRAY_FILTER_USE_KEY);
        foreach ($types as $k => [$l]) echo '<button type="button" class="btn ghost small" data-type="', $k, '">', h($l), '</button>';
        echo '</div></div>';
        foreach ($types as $k => $x) { echo "<template data-modele=\"$k\">"; block_form('NUM', ['type' => $k], [], true); echo '</template>'; }
        echo '<details class="help"><summary>Mettre le texte en forme</summary><p>Les boutons au-dessus de chaque texte placent les signes pour vous.</p><ul><li><code>**gras**</code> et <code>__italique__</code></li><li><code>[texte du lien](/agenda)</code> pour un lien</li><li><code>- </code> en début de ligne pour une liste, <code>## </code> pour un intertitre</li><li>Une ligne vide sépare deux paragraphes</li></ul><p>Ces repères sont remplacés par vos réglages : ';
        echo implode(', ', array_map(fn($k) => "<code>{{$k}}</code>", ['association', 'Association', ...array_keys(MARKS)])), '.</p></details></div>';
        $f->field('Description pour les moteurs de recherche', 'description', ['as' => 'textarea', 'rows' => 2, 'maxlength' => 300, 'value' => $p['description']]);
        if ($own) {
            echo '<div class="line">';
            $f->field('Lien dans les menus', 'menu', ['as' => 'select', 'value' => $p['menu'], 'options' => MENUS]);
            $f->field('Ordre', 'position', ['type' => 'number', 'min' => 0, 'max' => 999, 'value' => $p['position'], 'class' => 'short']);
            echo '</div>';
            $f->check('En ligne. Sinon, seule l\'équipe voit la page.', 'published', (bool) $p['published']);
        }
        echo '<input type="hidden" name="revision" value="', h($p['revision']), '"><div class="save">';
        $f->status();
        echo '<div class="acts">'; $f->submit('Enregistrer'); echo '<button class="btn ghost" name="apercu" value="1" formtarget="_blank" data-apercevoir>Aperçu dans un nouvel onglet</button></div></div><input type="hidden" name="fin" value="1"></form>';
        if ($new) return;
        $old = rows('SELECT id, title, saved_at, saved_by FROM page_versions WHERE slug = ? ORDER BY id DESC', [$slug]);
        if ($old) {
            echo '<details class="box"><summary>Versions précédentes (', count($old), ')</summary><ul class="rows">';
            foreach ($old as $v) echo '<li><div class="grow"><strong>', h(stamp($v['saved_at'])), '</strong><p>', h($v['saved_by']), '</p></div>', action('restaurer', 'Remettre cette version', ['id' => $v['id']], 'Remplacer la page actuelle par cette version ?'), '</li>';
            echo '</ul></details>';
        }
        if (!$own && $p['revision']) echo '<div class="danger-zone">', action('origine', 'Revenir au texte d\'origine', [], 'Remplacer la page par le texte d\'origine ? La version actuelle reste dans la liste des versions.'), '</div>';
        if ($own) echo '<div class="danger-zone">', action('supprimer', 'Supprimer la page', [], 'Supprimer cette page ?', 'link danger'), '</div>';
    });
}
/** $slug : adresse actuelle, vide pour une nouvelle page. Une page d'origine reçoit sa première ligne ici. */
function write_page(array $q, string $slug, string $by): void {
    $v = [$q['slug'], $q['title'], $q['description'], json_blocks($q['blocks']), (int) $q['published'], $q['menu'], (int) $q['position'], $by];
    if ($slug !== '' && $q['revision']) {
        if (run('UPDATE pages SET slug = ?, title = ?, description = ?, blocks = ?, published = ?, menu = ?, position = ?, updated_by = ?, updated_at = NOW(), revision = revision + 1 WHERE slug = ? AND revision = ?', [...$v, $slug, (int) $q['revision']])->rowCount() !== 1) throw new DomainException('revision');
    } else run('INSERT INTO pages (slug, title, description, blocks, published, menu, position, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', $v);
}

/** Un bloc dans l'éditeur. « NUM » est remplacé par un numéro quand le bloc est ajouté. */
function block_form(string $n, array $b, array $errors, bool $open): void {
    [$label, $fields] = BLOCKS[$b['type']];
    $sum = cut(trim((string) preg_replace('~[*_#\[\]]+|\(\S+\)~u', '', ($b['titre'] ?? '') ?: ($b['texte'] ?? '') ?: ($b['bouton'] ?? '') ?: ($b['legende'] ?? ''))), 60);
    echo '<div class="block" data-bloc><details', $open ? ' open' : '', '><summary><b>', h($label), '</b> <span data-resume>', h($sum), '</span></summary><div class="block-in"><input type="hidden" name="b[', $n, '][type]" value="', $b['type'], '">';
    foreach ($fields as $k => $x) {
        [$l, $kind, $max] = $x; $hint = $x[3] ?? ''; $err = $errors["$n-$k"] ?? ''; $id = "b$n-$k"; $name = "b[$n][$k]";
        if ($kind === 'images') {
            $pics = page_pics($b[$k] ?? []);
            image_field($l, $name, $pics, $max, $hint ?: ($max > 1 ? "$max images au maximum." : 'JPEG ou PNG.'), '/admin/images', $err);
            continue;
        }
        $v = $b[$k] ?? '';
        $a = " id=\"$id\" name=\"$name\"" . ($err ? ' aria-invalid="true"' : '') . ($err || $hint ? " aria-describedby=\"$id-aide\"" : '');
        echo "<div class=\"field\"><label for=\"$id\">", h($l), '</label>';
        if ($kind === 'riche') {
            echo '<div class="format" data-format>';
            foreach (['gras' => 'Gras', 'italique' => 'Italique', 'lien' => 'Lien', 'liste' => 'Liste', 'intertitre' => 'Intertitre'] as $c => $t) echo "<button type=\"button\" data-signe=\"$c\">$t</button>";
            echo "</div><textarea$a rows=\"", min(14, max(3, substr_count($v, "\n") + intdiv(mb_strlen($v), 75) + 2)), "\" maxlength=\"$max\">\n", h($v), '</textarea>';
        } elseif ($kind === 'cote') echo "<select$a><option value=\"gauche\">À gauche du texte</option><option value=\"droite\"", $v === 'droite' ? ' selected' : '', '>À droite du texte</option></select>';
        else echo "<input$a maxlength=\"$max\" value=\"", h($v), '"', $kind === 'lien' ? ' autocapitalize="none" spellcheck="false" placeholder="/agenda, https://… ou une adresse e-mail"' : '', '>';
        if ($err || $hint) echo "<small id=\"$id-aide\"", $err ? ' class="err"' : '', '>', h($err ?: $hint), '</small>';
        echo '</div>';
    }
    if (!$fields) echo '<p>Rien à régler.</p>';
    echo '</div></details><div class="move"><button type="button" data-vers="haut" aria-label="Monter ce bloc">↑</button><button type="button" data-vers="bas" aria-label="Descendre ce bloc">↓</button><button type="button" data-apres aria-label="Ajouter un bloc en dessous">+</button><button type="button" data-oter aria-label="Retirer ce bloc">×</button></div></div>';
}
