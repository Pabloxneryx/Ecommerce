<?php
declare(strict_types=1);

/** Site d'un artiste. $root est vide sur un sous-domaine, « /leamartin » sur la plateforme. */
function artist(string $slug, string $path, string $root): never {
    $s = row('SELECT s.*, ' . sql_active('s.user_id') . ' AS active FROM sites s WHERE s.slug = ?', [$slug]);
    if (!$s) {
        // Ancienne adresse : les QR codes et les liens déjà partagés continuent de fonctionner.
        $now = row('SELECT s.slug, s.subdomain FROM old_slugs o JOIN sites s ON s.user_id = o.user_id WHERE o.slug = ?', [$slug]) ?? not_found();
        redirect(site_url($now) . ($path ? "/$path" : ''), 301);
    }
    $public = $s['published'] && !$s['suspended'] && $s['active'];
    if (!$public) {
        $u = user();
        if ((int) ($u['id'] ?? 0) !== (int) $s['user_id'] && !can('sites', $u)) not_found();
        header('Cache-Control: private, no-store');
    } elseif ($root && $s['subdomain'] && config('base')) redirect(site_url($s) . ($path ? "/$path" : '') . (($_SERVER['QUERY_STRING'] ?? '') ? '?' . $_SERVER['QUERY_STRING'] : ''), 301);

    $lang = 'fr';
    if ($path === 'en' || str_starts_with($path, 'en/')) { $lang = 'en'; $path = substr($path, 3); }
    if ($lang === 'en' && !$s['english']) not_found();
    if ($lang === 'en') { foreach (['tagline', 'bio', 'statement'] as $k) $s[$k] = $s[$k . '_en'] ?: $s[$k]; $s['discipline'] = discipline($s['discipline'], 'en'); }
    $c = ['s' => $s, 'uid' => (int) $s['user_id'], 'root' => $root, 'base' => $root . ($lang === 'en' ? '/en' : ''), 'lang' => $lang, 't' => ui($lang), 'public' => $public,
        'news' => (bool) val('SELECT EXISTS (SELECT 1 FROM posts WHERE user_id = ? AND visible = 1 AND blocked = 0) OR EXISTS (SELECT 1 FROM events WHERE user_id = ? AND ends >= CURDATE() AND blocked = 0)', [$s['user_id'], $s['user_id']])];
    if ($path === '') artist_home($c);
    if (preg_match('~^oeuvre/(?:[a-z0-9-]*-)?(\d{1,10})$~D', $path, $m)) artist_work($c, (int) $m[1]);
    if ($path === 'a-propos') artist_about($c);
    if ($path === 'contact') artist_contact($c);
    if ($path === 'actualites') artist_news($c);
    if (preg_match('~^actualites/(\d{1,10})$~D', $path, $m)) artist_post($c, (int) $m[1]);
    not_found();
}
function artist_page(array $c, string $title, string $path, callable $body, array $o = []): never {
    $s = $c['s']; $lang = $c['lang'];
    $home = site_url($s);
    $alt = ['canonical' => $home . ($lang === 'en' ? '/en' : '') . $path] + ($s['english'] ? ['fr' => $home . $path, 'en' => "$home/en$path"] : []);
    document($title ? "$title · {$s['name']}" : $s['name'] . ', ' . mb_strtolower($s['discipline']), function () use ($c, $s, $lang, $body) {
        if (!$c['public']) echo '<p class="draft-bar">', $s['suspended'] ? 'Ce site est suspendu par la modération.' : (!$s['active'] ? "Site masqué au public : la cotisation n'est plus à jour." : 'Brouillon : cette page n\'est pas visible du public.'), ' <a href="', (int) (user()['id'] ?? 0) === $c['uid'] ? '/espace">Retour à mon espace' : '/admin/sites/' . $c['uid'] . '">Retour à l\'administration', '</a></p>';
        site_frame($s, $c['base'], function () use ($body) { echo '<main>'; $body(); echo '</main>'; }, $lang, $c['news'], function () use ($c, $s, $lang) {
            $t = $c['t'];
            echo '<footer class="site-foot">', logo(), '<span>© ', h($s['name']), '. ', h($t['rights']), '</span><span>';
            if ($s['english']) echo '<a href="', h($lang === 'en' ? ($c['root'] ?: '/') : $c['root'] . '/en'), '" lang="', $lang === 'en' ? 'fr' : 'en', '">', h($t['other']), '</a>';
            echo '<a href="', h(url('/')), '">', h($t['hosted'] . ' ' . setting('nom')), '</a><a href="', h(url('/signaler?site=' . $s['slug'])), '">', h($t['report']), '</a></span></footer>';
        });
    }, $o + ['lang' => $lang, 'site' => $s['name'], 'og_title' => $title ? "$title, {$s['name']}" : $s['name'], 'description' => $s['tagline'] ?: join_([$s['name'], $s['discipline'], $s['city']]), 'noindex' => !$c['public'], 'alternates' => $alt, 'image_base' => $home === url('/' . $s['slug']) ? url() : $home]);
}
function artist_home(array $c): never {
    $works = array_map(fn($w) => in_lang($w, $c['lang']), works($c['uid']));
    $series = array_values(array_unique(array_filter(array_column($works, 'series'))));
    $active = in_array(get('serie'), $series, true) ? get('serie') : '';
    $shown = $active ? array_values(array_filter($works, fn($w) => $w['series'] === $active)) : $works;
    artist_page($c, '', '', function () use ($c, $shown, $series, $active) {
        echo '<h1 class="sr-only">', h($active ? "$active, {$c['s']['name']}" : $c['s']['name']), '</h1>';
        site_home($c['s'], $shown, $c['base'], $series, $active, $c['lang']);
        beacon($c['s']['slug']);
    }, ['image' => $works[0]['images'][0] ?? null]);
}
function artist_work(array $c, int $id): never {
    $works = works($c['uid']);
    $i = array_search($id, array_map(fn($w) => (int) $w['id'], $works), true);
    if ($i === false) not_found();
    [$w, $prev, $next] = array_map(fn($x) => $x ? in_lang($x, $c['lang']) : null, [$works[$i], $works[$i - 1] ?? null, $works[$i + 1] ?? null]);
    $lang = $c['lang']; $t = $c['t']; $base = $c['base'];
    artist_page($c, $w['title'], work_path($w), function () use ($c, $w, $prev, $next, $lang, $t, $base) {
        echo '<article class="piece"><div class="piece-pics">';
        foreach ($w['images'] as $n => $m) echo '<a href="', $m['large'], '" target="_blank" rel="noopener" title="', h($t['big']), '"><img src="', $m['large'], '" width="', $m['width'], '" height="', $m['height'], '" alt="', h(count($w['images']) > 1 ? "{$w['title']}, {$t['view']} " . ($n + 1) : $w['title']), '" loading="', $n ? 'lazy' : 'eager', '"></a>';
        if ($w['video_url']) video($w['video_url'], $w['title'], $lang);
        echo '</div><div class="piece-text"><h1>', h($w['title']), '</h1><p>', h(work_meta($w, $lang)), '</p>';
        if ($w['series']) echo '<p>', h($t['series']), $lang === 'en' ? ': ' : ' : ', '<a href="', h(($base ?: '/') . '?serie=' . rawurlencode($w['series'])), '">', h($w['series']), '</a></p>';
        if ($d = work_deal($w, $lang)) echo '<p class="deal">', h($d), '</p>';
        if ($w['description']) echo '<p class="pre">', h($w['description']), '</p>';
        echo '<a class="site-btn" href="', h("$base/contact?oeuvre={$w['id']}"), '">', h($t['ask']), '</a><nav class="piece-nav" aria-label="', h($t['near']), '">';
        echo $prev ? '<a href="' . h($base . work_path($prev)) . '">← ' . h($prev['title']) . '</a>' : '<span></span>';
        if ($next) echo '<a href="', h($base . work_path($next)), '">', h($next['title']), ' →</a>';
        echo '</nav></div>';
        beacon($c['s']['slug'], (int) $w['id']);
        $origin = $c['root'] ? url() : site_url($c['s']);
        $ld = array_filter(['@context' => 'https://schema.org', '@type' => 'VisualArtwork', 'name' => $w['title'], 'creator' => ['@type' => 'Person', 'name' => $c['s']['name']], 'image' => array_map(fn($m) => $origin . $m['large'], $w['images']), 'artMedium' => $w['technique'], 'dateCreated' => $w['year'], 'description' => $w['description']]);
        echo '<script type="application/ld+json">', json_encode($ld, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), '</script></article>';
    }, ['description' => mb_substr($w['description'], 0, 200) ?: work_meta($w, $lang), 'image' => $w['images'][0] ?? null]);
}
function artist_about(array $c): never {
    $s = $c['s']; $t = $c['t']; $lang = $c['lang'];
    $f = follow_form($c);
    artist_page($c, $t['about'], '/a-propos', function () use ($c, $s, $t, $lang, $f) {
        echo '<div class="about">';
        if ($p = portrait($s)) echo img($p, "{$t['portrait']} {$s['name']}", false, 'srcset="' . h("{$p['src']} 800w, {$p['large']} 2000w") . '" sizes="(min-width: 900px) 35vw, 90vw"');
        echo '<div class="about-text"><h1>', h($s['name']), '</h1><p>', h(join_([$s['discipline'], $s['city']])), '</p>';
        if ($s['bio']) echo '<p class="pre">', h($s['bio']), '</p>';
        if ($s['statement']) echo '<section><h2>', h($t['statement']), '</h2><p class="pre">', h($s['statement']), '</p></section>';
        if ($shows = exhibitions($c['uid'])) {
            echo '<section><h2>', h($t['shows']), '</h2><ul class="cv">';
            foreach ($shows as $e) echo '<li><span>', $e['year'], '</span><span><em>', h($e['title']), '</em>', h(join_([$e['venue'], $e['city']]) ? ', ' . join_([$e['venue'], $e['city']]) : ''), ' <small>(', h($e['kind'] === 'personnelle' ? $t['solo'] : $t['group']), ')</small></span></li>';
            echo '</ul></section>';
        }
        if ($s['video_url']) { echo '<section><h2>', h($t['visit']), '</h2>'; video($s['video_url'], $s['name'], $lang); echo '</section>'; }
        if ($s['website'] || $s['instagram']) {
            echo '<p class="links">';
            if ($s['website']) echo '<a href="', h($s['website']), '" rel="noopener nofollow ugc">', h(preg_replace('~^www\.~', '', (string) parse_url($s['website'], PHP_URL_HOST))), '</a>';
            if ($s['instagram']) echo '<a href="https://www.instagram.com/', h($s['instagram']), '/" rel="noopener nofollow ugc">Instagram @', h($s['instagram']), '</a>';
            echo '</p>';
        }
        follow_view($c, $f);
        echo '</div></div>';
    });
}
function artist_contact(array $c): never {
    $s = $c['s']; $t = $c['t']; $lang = $c['lang'];
    $f = new Form('ecrire', $lang);
    $w = ($id = (int) ($f->posted() ? $f->id('oeuvre') : (int) get('oeuvre'))) > 0 ? work($c['uid'], $id) : null;
    $w = $w ? in_lang($w, $lang) : null;
    if ($f->posted()) {
        $name = $f->text('name', 100, 'Indiquez votre nom.');
        $email = $f->email();
        $body = $f->area('body', 4000, 'Écrivez votre message.');
        $ok = "Message envoyé. L'artiste vous répondra directement par e-mail.";
        if ($f->valid()) {
            if ($f->trapped()) $f->ok = $ok;
            elseif ($f->stale()) $f->fail('La page était ouverte depuis longtemps, ou le formulaire a été envoyé trop vite. Envoyez-le à nouveau.');
            elseif (!allow('message:' . client_key(), 8, 60) || !allow("message-site:{$c['uid']}", 60, 60)) $f->fail('Vous avez envoyé beaucoup de messages. Réessayez dans une heure.');
            elseif (!$c['public']) $f->fail("Ce site n'est pas en ligne : le message n'a pas été envoyé.");
            else {
                run('INSERT INTO messages (user_id, artwork_id, name, email, body) VALUES (?, ?, ?, ?, ?)', [$c['uid'], $w['id'] ?? null, $name, $email, $body]);
                send_mail('message', (string) val('SELECT email FROM users WHERE id = ?', [$c['uid']]), "Nouveau message de $name", "$name ($email) vous écrit depuis votre site" . ($w ? " à propos de « {$w['title']} »" : '') . " :\n\n$body\n\nVous pouvez répondre directement à cet e-mail. Tous vos messages : " . url('/espace/messages'), $email);
                $f->ok = $ok;
            }
        }
    }
    artist_page($c, $t['contact'], '/contact', function () use ($f, $w, $s, $t, $lang) {
        echo '<div class="contact"><div><h1>', h("{$t['write']} {$s['name']}"), '</h1>';
        if ($w) echo '<figure>', $w['images'] ? img($w['images'][0], '') : '', '<figcaption>', h($t['regarding'] . " « {$w['title']} »"), '</figcaption></figure>';
        echo '</div>';
        if ($f->ok) echo '<p class="notice ok" role="status">', h(say($f->ok, $lang)), '</p>';
        else {
            $f->open();
            echo '<input type="hidden" name="oeuvre" value="', $w['id'] ?? '', '">';
            $f->trap();
            $f->field($t['name'], 'name', ['autocomplete' => 'name', 'required' => true, 'maxlength' => 100]);
            $f->field($t['email'], 'email', ['type' => 'email', 'autocomplete' => 'email', 'required' => true]);
            $f->field($t['message'], 'body', ['as' => 'textarea', 'rows' => 7, 'required' => true, 'maxlength' => 4000, 'value' => $w ? sprintf($t['hello'], $w['title']) : '']);
            $f->status();
            $f->submit($t['send'], 'site-btn');
            echo '<p class="fine">', h($t['privacy']), ' <a href="', h(url('/legal/confidentialite')), '">', h($t['privacyLink']), '</a></p></form>';
        }
        echo '</div>';
    });
}
function artist_news(array $c): never {
    $t = $c['t']; $lang = $c['lang']; $base = $c['base'];
    $f = follow_form($c);
    artist_page($c, $t['news'], '/actualites', function () use ($c, $t, $lang, $base, $f) {
        $posts = posts($c['uid']); $events = events($c['uid']);
        echo '<div class="news"><h1>', h($t['news']), '</h1>';
        if (!$posts && !$events) echo '<p class="site-empty">', h($t['noNews']), '</p>';
        if ($events) { echo '<section><h2>', h($t['coming']), '</h2>'; event_list($events, $lang); echo '</section>'; }
        foreach ($posts as $p) {
            $u = h("$base/actualites/{$p['id']}");
            echo '<article>', $p['images'] ? "<a href=\"$u\" tabindex=\"-1\" aria-hidden=\"true\">" . img($p['images'][0], '') . '</a>' : '', "<div><h2><a href=\"$u\">", h($p['title']), '</a></h2><p><small>', h(day($p['created_at'], $lang)), '</small></p>', $p['body'] ? '<p>' . h(cut($p['body'], 280)) . '</p>' : '', '</div></article>';
        }
        follow_view($c, $f);
        echo '</div>';
    });
}
function artist_post(array $c, int $id): never {
    $p = with_images(rows('SELECT * FROM posts WHERE id = ? AND user_id = ? AND visible = 1 AND blocked = 0', [$id, $c['uid']]), 'post_id')[0] ?? not_found();
    artist_page($c, $p['title'], "/actualites/$id", function () use ($c, $p) {
        echo '<article class="post"><h1>', h($p['title']), '</h1><p><small>', h(day($p['created_at'], $c['lang'])), '</small></p>', $p['body'] ? '<p class="pre">' . h($p['body']) . '</p>' : '';
        if ($p['video_url']) video($p['video_url'], $p['title'], $c['lang']);
        foreach ($p['images'] as $m) echo '<img src="', $m['large'], '" width="', $m['width'], '" height="', $m['height'], '" alt="" loading="lazy">';
        echo '<p><a href="', h($c['base'] . '/actualites'), '">← ', h($c['t']['allNews']), '</a></p></article>';
    }, ['description' => mb_substr($p['body'], 0, 200), 'image' => $p['images'][0] ?? null]);
}

/** Abonnement aux actualités, avec confirmation par e-mail. */
function follow_form(array $c): Form {
    $f = new Form('suivre', $c['lang']);
    if (!$f->posted()) return $f;
    $email = $f->email();
    $ok = 'Presque fini : ouvrez le lien que nous venons de vous envoyer par e-mail.';
    if (!$f->valid()) return $f;
    if ($f->trapped()) $f->ok = $ok;
    elseif ($f->stale()) $f->fail('La page était ouverte depuis longtemps, ou le formulaire a été envoyé trop vite. Envoyez-le à nouveau.');
    elseif (!can_mail() || !$c['public']) $f->fail("L'abonnement est indisponible pour le moment.");
    elseif (!allow('suivre:' . client_key(), 10, 60) || !allow('suivre:' . sha($email), 5, 60)) $f->fail('Trop de demandes. Réessayez dans une heure.');
    else {
        run('INSERT INTO followers (user_id, email, token) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE email = VALUES(email)', [$c['uid'], $email, token()]);
        $r = row('SELECT token, confirmed FROM followers WHERE user_id = ? AND email = ?', [$c['uid'], $email]);
        // Même réponse si la personne est déjà abonnée : on ne révèle pas qui suit qui.
        if (!$r['confirmed']) send_mail('abonnement', $email, "Confirmez votre abonnement à {$c['s']['name']}", "Bonjour,\n\nPour recevoir les actualités de {$c['s']['name']}, confirmez votre adresse ici :\n" . url('/suivre?jeton=' . $r['token']) . "\n\nSi vous n'avez rien demandé, ignorez ce message : vous ne recevrez rien d'autre.");
        $f->ok = $ok;
    }
    return $f;
}
function follow_view(array $c, Form $f): void {
    if (!can_mail()) return; // Absent tant que l'envoi d'e-mails n'est pas configuré.
    $t = $c['t'];
    echo '<section class="follow" id="suivre"><h2>', h($t['follow']), '</h2>';
    if ($f->ok) echo '<p class="notice ok" role="status">', h(say($f->ok, $c['lang'])), '</p>';
    else {
        $f->open('', 'action="#suivre"');
        $f->trap();
        $f->field($t['email'], 'email', ['type' => 'email', 'autocomplete' => 'email', 'required' => true, 'hint' => $t['followHint']]);
        $f->status();
        $f->submit($t['subscribe'], 'site-btn');
        echo '</form>';
    }
    echo '</section>';
}
