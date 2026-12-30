<?php
declare(strict_types=1);


function home(): never { content_page(content('accueil')); }

function filter_form(array $f, string $path, bool $dispo = false): void { ?>
<form action="<?= $path ?>" class="filters" role="search">
  <div class="field"><label for="q">Rechercher</label><input id="q" name="q" type="search" value="<?= h($f['q']) ?>" placeholder="<?= $dispo ? 'Titre, technique, artiste' : 'Nom, ville' ?>"></div>
  <div class="field"><label for="discipline">Discipline</label><select id="discipline" name="discipline"><option value="">Toutes</option><?php foreach (DISCIPLINES as $d): ?><option<?= $d === $f['discipline'] ? ' selected' : '' ?>><?= h($d) ?></option><?php endforeach ?></select></div>
  <?php if ($dispo): ?><label class="check"><input type="checkbox" name="dispo" value="1"<?= $f['dispo'] ? ' checked' : '' ?>> Disponibles seulement</label><?php endif ?>
  <button class="btn small">Filtrer</button>
  <?php if ($f['q'] !== '' || $f['discipline'] || $f['dispo']): ?><a href="<?= $path ?>">Tout afficher</a><?php endif ?>
</form><?php }
function pager(array $params, int $page, bool $more, string $path): void {
    if ($page === 1 && !$more) return;
    $href = fn($n) => h($path . '?' . http_build_query(array_filter($params, fn($v) => $v !== '' && $v !== false) + ['page' => $n]));
    echo '<nav class="pager" aria-label="Pages">', $page > 1 ? '<a href="' . $href($page - 1) . '">← Page précédente</a>' : '', $more ? '<a href="' . $href($page + 1) . '">Page suivante →</a>' : '', '</nav>';
}
function artists(): never {
    $f = filters();
    [$list, $more] = explore_artists($f);
    wide('artistes', function () use ($f, $list, $more) {
        filter_form($f, '/artistes');
        if ($list) { echo '<div class="artists">'; foreach ($list as $a) artist_card($a); echo '</div>'; }
        else echo '<p class="empty">', $f['q'] !== '' || $f['discipline'] ? 'Aucun artiste ne correspond à cette recherche.' : 'Aucun site n\'est encore en ligne. <a href="/inscription">Ouvrez le premier</a>.', '</p>';
        pager(['q' => $f['q'], 'discipline' => $f['discipline']], $f['page'], $more, '/artistes');
    });
}
function artworks(): never {
    $f = filters();
    [$list, $more] = explore_works($f);
    wide('oeuvres', function () use ($f, $list, $more) {
        filter_form($f, '/oeuvres', true);
        if ($list) {
            wall($list);
        } else echo '<p class="empty">', $f['q'] !== '' || $f['discipline'] || $f['dispo'] ? 'Aucune œuvre ne correspond à cette recherche.' : 'Aucune œuvre n\'est encore en ligne. <a href="/inscription">Accrochez la première</a>.', '</p>';
        pager(['q' => $f['q'], 'discipline' => $f['discipline'], 'dispo' => $f['dispo'] ? '1' : ''], $f['page'], $more, '/oeuvres');
    });
}
function shows(): never {
    $list = array_filter(collectives(), fn($c) => $c['works'] > 0);
    wide('expositions', function () use ($list) {
        if (!$list) echo '<p class="empty">Aucune exposition en ce moment. <a href="/oeuvres">Voir toutes les œuvres</a></p>';
        echo '<div class="posters">';
        foreach ($list as $c) {
            $l = theme_look($c['theme']); [, $bg, $ink] = PALETTES[$l['palette']];
            echo '<a href="/expositions/', $c['slug'], '"', st("background:$bg;color:$ink;font-family:" . font_var($l['font'])), '><strong>', h($c['title']), '</strong><span>', plural((int) $c['works'], 'œuvre'), '</span></a>';
        }
        echo '</div>';
    });
}
function show(string $slug): never {
    $c = collectives(true, 'c.slug = ?', [$slug])[0] ?? not_found();
    if (!$c['published'] && !can('expositions')) not_found();
    $works = collective_works((int) $c['id']);
    page($c['title'], function () use ($c, $works) {
        $l = theme_look($c['theme']);
        echo '<div ', look_attr($l), '><div class="site-in show-page"><h1>', h($c['title']), '</h1>', $c['intro'] ? '<p class="pre site-intro">' . h($c['intro']) . '</p>' : '';
        works_view($works, $l['layout'], fn($w) => site_url($w) . work_path($w), 'fr', true);
        echo '</div></div>';
    }, ['description' => cut($c['intro'], 200), 'noindex' => !$c['published'], 'image' => $works[0]['images'][0] ?? null, 'image_base' => url()]);
}
function agenda_page(): never {
    wide('agenda', function () {
        $e = agenda();
        if ($e) event_list($e, 'fr', fn($x) => '<p>' . ($x['slug'] ? '<a href="' . h(site_url($x)) . '">' . h($x['artist']) . '</a>' : h(asso(true))) . '</p>');
        else echo "<p class=\"empty\">Aucune date à venir pour l'instant.</p>";
    });
}

function certificate_search(): never {
    if ($c = read_code(get('code'))) redirect("/certificat/$c");
    slim('certificat', function () { ?>
<form class="form"><div class="field"><label for="code">Numéro du certificat</label><input id="code" name="code" required maxlength="20" placeholder="ABCD-EFGH-JKLM" autocapitalize="characters" autocomplete="off" spellcheck="false"></div><button class="btn">Vérifier</button></form><?php
    });
}
function certificate_page(string $raw): never {
    // Assez large pour une foire, trop étroit pour deviner des numéros.
    if (!allow('certificat:' . client_key(), 60, 60)) { http_response_code(429); message_page('Trop de vérifications', 'Réessayez dans une heure.'); }
    $c = row('SELECT c.*, COALESCE(s.suspended, 0) AS suspended FROM certificates c LEFT JOIN sites s ON s.user_id = c.user_id WHERE c.code = ?', [read_code($raw)]);
    if (!$c) {
        http_response_code(404);
        narrow('Certificat introuvable', function () { echo '<p class="notice bad">Aucun certificat ne porte ce numéro. Vérifiez la saisie, puis contactez l\'artiste en cas de doute.</p><p><a href="/certificat">Saisir un autre numéro</a></p>'; }, ['noindex' => true]);
    }
    $rows = array_filter(['Artiste' => $c['artist'], 'Titre' => $c['title'], 'Technique' => $c['technique'], 'Dimensions' => $c['size'], 'Année' => $c['year'], 'Exemplaire' => $c['edition'] ?: 'Pièce unique', 'Signature' => $c['signature'], 'Établi le' => day($c['issued']), 'Numéro' => $c['code']]);
    page("Certificat d'authenticité", function () use ($c, $rows) { ?>
<div class="wrap page"><h1>Certificat d'authenticité</h1>
<?php if ($c['revoked_at']): ?><p class="notice bad">Ce certificat a été annulé par <?= $c['revoked_by'] === 'equipe' ? h(asso()) : "l'artiste" ?>. Il n'est plus valable.</p>
<?php else: ?><p class="notice ok">Ce certificat a bien été émis depuis le compte de l'artiste. Comparez l'œuvre et le document signé avec les informations ci-dessous.</p><?php endif ?>
<div class="two cert"><?php if ($c['has_image'] && !$c['suspended']): ?><img src="/certificat/<?= $c['code'] ?>/image" alt="<?= h($c['title']) ?>"><?php endif ?>
<div><dl><?php foreach ($rows as $k => $v): ?><div><dt><?= $k ?></dt><dd><?= h($v) ?></dd></div><?php endforeach ?></dl>
<p class="fine">Certificat établi par l'artiste, sous sa responsabilité. <?= h(asso(true)) ?> n'expertise pas les œuvres.</p></div></div></div><?php
    }, ['noindex' => true]);
}
function certificate_image(string $code): never {
    if (!val('SELECT 1 FROM certificates c WHERE code = ? AND has_image = 1 AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.user_id = c.user_id AND s.suspended = 1)', [$code])) not_found();
    header('X-Robots-Tag: noindex');
    send_file(cert_file($code), 'image/jpeg', 3600);
}

function report_page(): never {
    $f = new Form('signaler');
    if ($f->posted()) {
        $slug = strtolower($f->text('slug', 200, 'Indiquez le site concerné.'));
        $email = $f->email();
        $reason = $f->area('reason', 4000, 'Expliquez ce qui pose problème.');
        if ($f->valid()) {
            // On accepte aussi l'adresse complète collée depuis le navigateur.
            if (preg_match('~^(?:https?://)?([^/]+)(?:/([a-z0-9-]+))?~', $slug, $m)) $slug = $m[1] === parse_url(url(), PHP_URL_HOST) ? ($m[2] ?? '') : (config('base') && str_ends_with($m[1], '.' . config('base')) ? strstr($m[1], '.', true) : $m[1]);
            $uid = val('SELECT user_id FROM sites WHERE slug = ?', [$slug]) ?? val('SELECT user_id FROM old_slugs WHERE slug = ?', [$slug]);
            if ($f->trapped()) $f->ok = 'Signalement reçu. Merci, nous allons l\'examiner.';
            elseif ($f->stale()) $f->fail('La page était ouverte depuis longtemps, ou le formulaire a été envoyé trop vite. Envoyez-le à nouveau.');
            elseif (!allow('signal:' . client_key(), 5, 60)) $f->fail('Trop de signalements. Réessayez dans une heure.');
            elseif (!$uid) $f->fail('Site introuvable : vérifiez son adresse.', 'slug');
            else {
                run('INSERT INTO reports (user_id, email, reason, note) VALUES (?, ?, ?, ?)', [$uid, $email, $reason, '']);
                foreach (rows("SELECT email FROM users WHERE role IN ('admin', 'moderateur') AND disabled = 0") as $a) send_mail('signalement', $a['email'], 'Un contenu a été signalé', "Le site « $slug » a été signalé :\n\n" . cut($reason, 600) . "\n\nTraiter le signalement : " . url('/admin/signalements'));
                $f->ok = 'Signalement reçu. Merci, nous allons l\'examiner.';
            }
        }
    }
    slim('signaler', function () use ($f) {
        if ($f->ok) { echo '<p class="notice ok" role="status">', h($f->ok), '</p>'; return; }
        $f->open();
        $f->trap();
        $f->field("Nom du site dans l'adresse", 'slug', ['required' => true, 'maxlength' => 200, 'value' => get('site'), 'hint' => 'Par exemple : camilleaubrac']);
        $f->field('Votre e-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'email']);
        $f->field('Que se passe-t-il ?', 'reason', ['as' => 'textarea', 'rows' => 6, 'required' => true, 'maxlength' => 4000]);
        $f->status();
        $f->submit('Envoyer le signalement');
        echo '</form>';
    });
}

/** Confirmation par bouton : les antivirus de messagerie ouvrent les liens tout seuls. */
function follow_page(): never {
    $t = get('jeton');
    if (doing('abonner')) { run('UPDATE followers SET confirmed = 1 WHERE token = ?', [(string) $_POST['jeton']]); redirect('/suivre?etat=confirme'); }
    if (doing('desabonner')) { run('DELETE FROM followers WHERE token = ?', [(string) $_POST['jeton']]); redirect('/suivre?etat=fini'); }
    $f = $t ? row('SELECT s.name, f.confirmed FROM followers f JOIN sites s ON s.user_id = f.user_id WHERE f.token = ?', [$t]) : null;
    narrow('Abonnement', function () use ($f, $t) {
        if (get('etat') === 'confirme') echo "<p class=\"notice ok\">C'est fait : vous recevrez les prochaines actualités.</p>";
        elseif (get('etat') === 'fini') echo '<p class="notice ok">Vous êtes désinscrit. Vous ne recevrez plus rien.</p>';
        elseif (!$f) echo "<p>Ce lien n'est plus valable, ou vous êtes déjà désinscrit.</p>";
        elseif (get('fin') || $f['confirmed']) echo '<p>Ne plus recevoir les actualités de ', h($f['name']), ' ?</p>', action('desabonner', 'Me désinscrire', ['jeton' => $t], '', 'btn');
        else echo '<p>Recevoir les actualités de ', h($f['name']), ' par e-mail ?</p>', action('abonner', 'Confirmer mon abonnement', ['jeton' => $t], '', 'btn');
    }, ['noindex' => true, 'secret' => true]);
}
/** Un adhérent ne veut plus des annonces de l'association. La signature du lien suffit : ni compte, ni session. */
function news_page(): never {
    $id = (int) get('m');
    $ok = db_ready(3) && $id > 0 && hash_equals(news_sign($id), get('s')) ? row('SELECT id, email, no_news FROM members WHERE id = ?', [$id]) : null;
    if (method() === 'POST' && $ok) {
        $off = ($_POST['do'] ?? '') === 'reprendre' ? 0 : 1;
        run('UPDATE members SET no_news = ? WHERE id = ?', [$off, $id]);
        if ($off) run("DELETE m FROM mails m JOIN broadcasts b ON b.id = m.broadcast_id WHERE m.recipient = ? AND m.status = 'attente' AND b.mandatory = 0", [$ok['email']]);
        if ($off !== (int) $ok['no_news']) audit($off ? 'annonces-refusees' : 'annonces-reprises', $ok['email']);
        redirect("/annonces?m=$id&s=" . news_sign($id));
    }
    narrow("Annonces de l'association", function () use ($ok) {
        if (!$ok) echo "<p>Ce lien n'est plus valable.</p>";
        elseif ($ok['no_news']) echo '<p class="notice ok">Vous ne recevez plus les annonces de ', h(asso()), '.</p><p>Les relances de cotisation et les convocations vous arrivent toujours.</p>', action('reprendre', 'Les recevoir à nouveau', [], '', 'btn ghost');
        else echo '<p>Ne plus recevoir les annonces de ', h(asso()), ' ? Les relances de cotisation et les convocations vous arriveront toujours.</p>', action('arreter', 'Ne plus les recevoir', [], '', 'btn');
    }, ['noindex' => true, 'secret' => true]);
}
function contact_page(): never {
    $f = new Form('contact');
    if ($f->posted()) {
        $name = $f->text('name', 100, 'Indiquez votre nom.');
        $email = $f->email();
        $body = $f->area('body', 4000, 'Écrivez votre message.');
        if ($f->valid()) {
            if ($f->trapped()) $f->ok = 'Message envoyé. Merci, nous vous répondrons par e-mail.';
            elseif ($f->stale()) $f->fail('La page était ouverte depuis longtemps, ou le formulaire a été envoyé trop vite. Envoyez-le à nouveau.');
            elseif (!allow('contact:' . client_key(), 5, 60) || !allow('contact', 100, 60)) $f->fail('Beaucoup de messages ont été envoyés. Réessayez dans une heure.');
            elseif (!db_ready(3)) $f->fail('Le formulaire est en maintenance. Réessayez un peu plus tard.');
            else {
                run('INSERT INTO contact_messages (name, email, body) VALUES (?, ?, ?)', [$name, $email, $body]);
                if ($to = contact_to()) send_mail('message', $to, "Message de $name", "$name ($email) écrit à l'association depuis la page Contact :\n\n$body\n\nVous pouvez répondre directement à cet e-mail. Tous les messages : " . url('/admin/messages'), $email);
                $f->ok = 'Message envoyé. Merci, nous vous répondrons par e-mail.';
            }
        }
    }
    slim('contact', function () use ($f) {
        if ($f->ok) { echo '<p class="notice ok" role="status">', h($f->ok), '</p>'; return; }
        $u = user();
        $f->open(); $f->trap();
        $f->field('Votre nom', 'name', ['required' => true, 'maxlength' => 100, 'autocomplete' => 'name', 'value' => $u['name'] ?? '']);
        $f->field('Votre e-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'email', 'value' => $u['email'] ?? '']);
        $f->field('Message', 'body', ['as' => 'textarea', 'rows' => 7, 'required' => true, 'maxlength' => 4000]);
        $f->status(); $f->submit('Envoyer');
        echo '</form>';
    });
}
/** Désinscription en un clic des messageries (en-tête List-Unsubscribe). */
function one_click_unsubscribe(): never {
    if (method() !== 'POST') redirect('/suivre?fin=1&jeton=' . rawurlencode(get('jeton')));
    run('DELETE FROM followers WHERE token = ?', [get('jeton')]);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Désinscription enregistrée.');
}

function legal(string $p): never { content_page(content($p)); }
/** Page créée dans l'administration. L'équipe voit aussi les brouillons. */
function free_page(array $p): never {
    if (!$p['published'] && !can('pages')) not_found();
    content_page($p, ['noindex' => !$p['published']]);
}

function robots(): never {
    header('Content-Type: text/plain; charset=utf-8');
    exit(setting('masquer_moteurs') === '1' ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nDisallow: /espace\nDisallow: /reinitialiser\nDisallow: /connexion\n\nSitemap: " . url('/sitemap.xml') . "\n");
}
function sitemap(): never {
    $u = array_map(fn($p) => url($p), ['', '/artistes', '/oeuvres', '/expositions', '/agenda', '/contact', '/inscription']);
    foreach (rows('SELECT s.slug, s.subdomain FROM sites s WHERE ' . sql_public()) as $s) array_push($u, site_url($s), site_url($s) . '/a-propos');
    if (pages_ready()) foreach (rows('SELECT slug FROM pages WHERE published = 1') as $p) if (!isset(BUILT_IN[$p['slug']])) $u[] = url('/' . $p['slug']);
    foreach (collectives() as $c) $u[] = url('/expositions/' . $c['slug']);
    foreach (rows('SELECT s.slug, s.subdomain, p.id FROM posts p JOIN sites s ON s.user_id = p.user_id WHERE p.visible = 1 AND p.blocked = 0 AND ' . sql_public() . ' ORDER BY p.id DESC LIMIT 5000') as $p) $u[] = site_url($p) . '/actualites/' . $p['id'];
    foreach (rows('SELECT s.slug, s.subdomain, w.id, w.title FROM artworks w JOIN sites s ON s.user_id = w.user_id WHERE w.visible = 1 AND w.blocked = 0 AND ' . sql_public() . ' ORDER BY w.id DESC LIMIT 40000') as $w) $u[] = site_url($w) . work_path($w);
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($u as $x) echo '<url><loc>', h($x), '</loc></url>';
    exit('</urlset>');
}
/** Où signaler une faille (RFC 9116). */
function security_txt(): never {
    header('Content-Type: text/plain; charset=utf-8');
    $m = setting('legal_email');
    if (!filter_var($m, FILTER_VALIDATE_EMAIL)) not_found();
    exit("Contact: mailto:$m\nExpires: " . gmdate('Y-m-d\TH:i:s\Z', strtotime('+6 months')) . "\nPreferred-Languages: fr, en\nCanonical: " . url('/.well-known/security.txt') . "\n");
}
