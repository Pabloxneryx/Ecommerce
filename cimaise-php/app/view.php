<?php
declare(strict_types=1);

/** Enveloppe HTML commune. Le corps est produit d'abord : sa feuille de style signée se place dans l'en-tête. */
function document(string $title, callable $body, array $o = []): never {
    ob_start();
    $body();
    $html = (string) ob_get_clean();
    $v = '?v=' . VERSION;
    $noindex = !empty($o['noindex']) || setting('masquer_moteurs') === '1';
    if ($noindex) header('X-Robots-Tag: noindex, nofollow');
    if (!empty($o['secret'])) header('Referrer-Policy: strict-origin');
    header('Content-Type: text/html; charset=utf-8');
    if (!headers_sent() && !array_filter(headers_list(), fn($x) => stripos($x, 'cache-control:') === 0)) header('Cache-Control: no-cache');
    $desc = $o['description'] ?? '';
    echo '<!doctype html><html lang="' . ($o['lang'] ?? 'fr') . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>', h($title), '</title>';
    if ($desc) echo '<meta name="description" content="', h($desc), '">';
    if ($noindex) echo '<meta name="robots" content="noindex, nofollow">';
    foreach ($o['alternates'] ?? [] as $l => $u) echo $l === 'canonical' ? '<link rel="canonical" href="' . h($u) . '">' : '<link rel="alternate" hreflang="' . $l . '" href="' . h($u) . '">';
    $og = ['og:title' => $o['og_title'] ?? $title, 'og:description' => $desc, 'og:site_name' => $o['site'] ?? setting('nom'), 'og:type' => 'website', 'og:locale' => ($o['lang'] ?? 'fr') === 'en' ? 'en_GB' : 'fr_FR'];
    if (!empty($o['image'])) $og += ['og:image' => $o['image_base'] . $o['image']['large'], 'og:image:width' => $o['image']['width'], 'og:image:height' => $o['image']['height']];
    foreach ($og as $k => $x) if ($x !== '') echo "<meta property=\"$k\" content=\"", h($x), '">';
    echo '<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/polices.css', $v, '"><link rel="stylesheet" href="/css/plateforme.css', $v, '"><link rel="stylesheet" href="/css/site.css', $v, '">';
    if (!empty($o['admin'])) echo '<link rel="stylesheet" href="/css/admin.css', $v, '">';
    echo sheet(), '<script src="/js/cimaise.js', $v, '" defer></script></head><body>', $html, '</body></html>';
    exit;
}

/** Logo de l'association, dans la couleur du texte qui l'entoure. */
function logo(): string {
    $l = '<span class="logo" role="img" aria-label="' . h(preg_replace("~^l'~", '', asso())) . '"></span>';
    return setting('lien_association') ? '<a href="' . h(setting('lien_association')) . '" class="logo-link">' . $l . '</a>' : $l;
}

/** Page de la plateforme. */
function page(string $title, callable $body, array $o = []): never {
    $o['description'] ??= '';
    document(($o['raw_title'] ?? false) ? $title : "$title · " . setting('nom'), function () use ($body, $o) {
        $u = user(); $nom = h(setting('nom')); ?>
<a href="#contenu" class="skip">Aller au contenu</a>
<?php if (setting('annonce')): ?><p class="announce"><?= h(setting('annonce')) ?></p><?php endif ?>
<header class="top"><div class="wrap">
  <div class="brands"><a href="<?= h(url('/')) ?>" class="brand"><?= $nom ?></a><?= logo() ?></div>
  <nav aria-label="Principale">
    <a href="/artistes">Artistes</a><a href="/oeuvres">Œuvres</a><a href="/expositions">Expositions</a><a href="/agenda">Agenda</a><?php foreach (menu_pages('haut') as $m): ?><a href="/<?= h($m['slug']) ?>"><?= h(fill($m['title'])) ?></a><?php endforeach ?>
    <?php if ($u): ?><?php if (is_team($u)): ?><a href="/admin">Administration</a><?php endif ?><a href="<?= own_site_exists($u) ? '/espace' : '/espace/securite' ?>" class="strong"><?= own_site_exists($u) ? 'Mon espace' : 'Mon compte' ?></a>
    <?php else: ?><a href="/connexion">Connexion</a><a href="/inscription" class="strong">Créer mon site</a><?php endif ?>
  </nav>
</div></header>
<main id="contenu"><?php $body() ?></main>
<footer class="bottom"><div class="wrap">
  <div class="brands"><a href="/" class="brand"><?= $nom ?></a><?= logo() ?></div>
  <nav aria-label="Pied de page">
    <?php foreach (['/artistes' => 'Artistes', '/oeuvres' => 'Œuvres', '/expositions' => 'Expositions', '/agenda' => 'Agenda'] + array_column(array_map(fn($m) => ['/' . $m['slug'], fill($m['title'])], menu_pages('bas')), 1, 0) + ['/contact' => 'Contact', '/certificat' => 'Vérifier un certificat', '/signaler' => 'Signaler un contenu', '/legal/conditions' => "Conditions d'utilisation", '/legal/confidentialite' => 'Confidentialité', '/legal/mentions' => 'Mentions légales'] as $k => $l): ?><a href="<?= $k ?>"><?= h($l) ?></a><?php endforeach ?>
  </nav>
</div></footer><?php
    }, $o);
}
function own_site_exists(array $u): bool { return $u['role'] === 'artiste' || (bool) val('SELECT 1 FROM sites WHERE user_id = ?', [$u['id']]); }
/** Page étroite : un titre et un contenu. */
function narrow(string $title, callable $body, array $o = []): never {
    page($title, function () use ($title, $body) { echo '<div class="wrap narrow page"><h1>', h($title), '</h1>', take_flash(); $body(); echo '</div>'; }, $o);
}
function message_page(string $title, string $text, bool $home = true): never {
    while (ob_get_level() > 1) ob_end_clean();
    document($title, function () use ($title, $text, $home) {
        echo '<main class="wrap center"><h1>', h($title), '</h1><p>', h($text), '</p>', $home ? '<a class="btn" href="' . h(url('/')) . '">Aller à l\'accueil</a>' : '', '</main>';
    }, ['noindex' => true]);
}

// Sites d'artistes ------------------------------------------------------------------------------------------------

/** Classes et couleurs d'un thème, à poser sur l'élément « site ». */
function look_attr(array $l): string {
    [, $bg, $ink] = PALETTES[$l['palette']] ?? PALETTES['blanc'];
    return "class=\"site font-{$l['font']} cadre-{$l['cadre']} tete-{$l['entete']}\"" . st("--bg:$bg;--ink:$ink");
}
function img(array $i, string $alt, bool $lazy = true, string $extra = ''): string {
    return '<img src="' . h($i['src']) . '" width="' . $i['width'] . '" height="' . $i['height'] . '" alt="' . h($alt) . '"' . ($lazy ? ' loading="lazy"' : '') . " $extra>";
}
const SIZES = ['mosaique' => '(min-width: 900px) 33vw, 50vw', 'grille' => '(min-width: 900px) 33vw, 50vw', 'planche' => '200px', 'index' => '140px'];

/** L'accrochage. $href donne l'adresse de chaque œuvre ; l'artiste n'est nommé que dans les expositions collectives. */
function works_view(array $works, string $layout, callable $href, string $lang = 'fr', bool $artist = false): void {
    echo "<div class=\"works works-$layout\"" . ($layout === 'accrochage' && $works ? ' tabindex="0" role="group" aria-label="' . h(ui($lang)['scroll']) . '"' : '') . '>';
    foreach ($works as $w) {
        $i = $w['images'][0] ?? null;
        $r = $i ? round($i['width'] / $i['height'], 4) : 1;
        echo '<a href="', h($href($w)), '" class="work"><figure', st("--r:$r"), '>';
        if ($i) echo '<div class="pic">', img($i, $w['title'], true, 'srcset="' . h("{$i['src']} 800w, {$i['large']} 2000w") . '" sizes="' . (SIZES[$layout] ?? '(min-width: 900px) 60vw, 90vw') . '"'), '</div>';
        echo '<figcaption><strong>', h($w['title']), '</strong>';
        if ($artist) echo '<span>', h($w['artist']), '</span>';
        if ($m = work_meta($w, $lang)) echo '<span>', h($m), '</span>';
        if ($d = work_deal($w, $lang)) echo '<span class="deal">', h($d), '</span>';
        echo '</figcaption></figure></a>';
    }
    echo '</div>';
}
function site_frame(array $s, string $base, callable $body, string $lang = 'fr', bool $news = false, ?callable $footer = null): void {
    $t = ui($lang);
    $links = ['' => $t['works']] + ($news ? ['/actualites' => $t['news']] : []) + ['/a-propos' => $t['about'], '/contact' => $t['contact']];
    echo '<div ', look_attr($s), " lang=\"$lang\"><div class=\"site-in\"><header class=\"site-head\"><a href=\"", h($base ?: '/'), '" class="site-name">', h($s['name']), '</a><nav aria-label="', h($t['siteNav']), '">';
    foreach ($links as $p => $l) echo '<a href="', h($base . $p ?: '/'), '">', h($l), '</a>';
    echo '</nav></header><div class="site-main">';
    $body();
    echo '</div>';
    if ($footer) $footer();
    echo '</div></div>';
}
function site_home(array $s, array $works, string $base, array $series = [], string $active = '', string $lang = 'fr'): void {
    $t = ui($lang);
    echo '<p class="site-intro">', h($s['tagline'] ?: join_([$s['discipline'], $s['city']])), '</p>';
    if ($series) {
        echo '<nav class="series" aria-label="', h($t['seriesNav']), '"><a href="', h($base ?: '/'), '"', $active ? '' : ' aria-current="page"', '>', h($t['all']), '</a>';
        foreach ($series as $x) echo '<a href="', h(($base ?: '/') . '?serie=' . rawurlencode($x)), '"', $x === $active ? ' aria-current="page"' : '', '>', h($x), '</a>';
        echo '</nav>';
    }
    if (!$works) echo '<p class="site-empty">', h($t['empty']), '</p>';
    works_view($works, $s['layout'], fn($w) => $base . work_path($w), $lang);
}
/** Rien n'est chargé chez YouTube ou Vimeo avant le clic. */
function video(string $url, string $title, string $lang): void {
    if (!$v = parse_video($url)) return;
    $t = ui($lang);
    echo '<button type="button" class="video" data-video="', h($v[1]), '" data-title="', h($title), '"><strong>▶ ', h($t['play']), '</strong><span>', h($t['playHint'] . ' ' . $v[0]), '</span></button>';
}
function beacon(string $slug, int $work = 0): void { echo '<span hidden data-vue="', h($slug), '" data-oeuvre="', $work, '"></span>'; }
function event_list(array $events, string $lang = 'fr', ?callable $who = null): void {
    echo '<ul class="events">';
    foreach ($events as $e) {
        echo '<li><p class="when"><strong>', h(days($e['starts'], $e['ends'], $lang)), '</strong>', $e['hours'] ? '<span>' . h($e['hours']) . '</span>' : '', '</p><div><h3>', h($e['title']), '</h3><p>', h(join_([event_kind($e['kind'], $lang), $e['venue'], $e['city']])), '</p>';
        if ($who) echo $who($e);
        if ($e['description']) echo '<p class="pre">', h($e['description']), '</p>';
        if ($e['url']) echo '<p><a href="', h($e['url']), '" rel="noopener nofollow ugc">', h(ui($lang)['more']), '</a></p>';
        echo '</div></li>';
    }
    echo '</ul>';
}

// Éléments de formulaire ------------------------------------------------------------------------------------------

/** Choix d'un thème complet, puis réglages un par un. Les vignettes montrent les œuvres de l'artiste. */
function look_picker(array $look, array $works, string $prefix = ''): void {
    $pics = [];
    foreach ($works as $w) if ($w['images']) $pics[] = $w['images'][0]['src'];
    echo '<div role="group" aria-label="Thèmes" class="themes" data-themes="', $prefix, '">';
    foreach (THEMES as $label => $t) {
        [$layout, $palette, $font, $cadre, $entete] = $t;
        [, $bg, $ink] = PALETTES[$palette];
        $on = $t === array_map(fn($k) => $look[$k], array_keys(LOOK_KEYS));
        echo '<button type="button" class="theme" aria-pressed="', $on ? 'true' : 'false', '" data-look="', implode(',', $t), '"><span class="mini mini-', $cadre, ' mini-', $entete, '"', st("background:$bg;color:$ink"), ' aria-hidden="true"><b', st('font-family:' . font_var($font)), '>', h(preg_split('~[ -]~', $label)[0]), '</b><span class="mini-', $layout, '">';
        for ($i = 0; $i < ($layout === 'planche' ? 12 : 3); $i++) echo '<i', st($pics ? 'background-image:url("' . $pics[$i % count($pics)] . '")' : 'opacity:.35'), '></i>';
        echo '</span></span>', h($label), '</button>';
    }
    echo '</div><details class="tune"><summary>Ajuster le thème</summary><div class="looks">';
    $choices = function (string $legend, string $k) use ($look, $prefix) {
        echo '<fieldset><legend>', $legend, '</legend>';
        foreach (LOOK_KEYS[$k] as $v => $o) echo '<label class="opt ', $k === 'font' ? "face-$v" : '', '"><input type="radio" name="', $prefix . $k, '" value="', $v, '"', $look[$k] === $v ? ' checked' : '', '><span><strong>', h($o[0]), '</strong>', isset($o[1]) ? '<small>' . h($o[1]) . '</small>' : '', '</span></label>';
        echo '</fieldset>';
    };
    $choices('Accrochage', 'layout');
    echo '<fieldset class="swatches"><legend>Mur : <span data-wall>', h(mb_strtolower(PALETTES[$look['palette']][0])), '</span></legend>';
    foreach (PALETTES as $k => [$l, $bg, $ink]) echo '<label title="', h($l), '"><input type="radio" name="', $prefix, 'palette" value="', $k, '" data-bg="', $bg, '" data-ink="', $ink, '" data-label="', h(mb_strtolower($l)), '"', $look['palette'] === $k ? ' checked' : '', '><span', st("background:$bg;color:$ink"), '>Aa</span><span class="sr-only">', h($l), '</span></label>';
    echo '</fieldset>';
    $choices('Caractères', 'font'); $choices('Cadre', 'cadre'); $choices('En-tête', 'entete');
    echo '</div></details>';
}
function image_picker(Form $f, string $label, array $images, int $max, string $hint): void {
    // Après une erreur, on repart des images choisies et non de celles enregistrées.
    if ($f->posted() && $f->error) {
        $ids = $f->images($max);
        $found = $ids ? array_column(rows('SELECT id, width, height FROM images WHERE user_id = ? AND id IN (' . marks($ids) . ')', [user()['id'], ...$ids]), null, 'id') : [];
        $images = array_values(array_filter(array_map(fn($id) => isset($found[$id]) ? pic($found[$id]) : null, $ids)));
    }
    image_field($label, 'images', $images, $max, $hint, '/images', $f->errors['images'] ?? '');
}
function image_field(string $label, string $name, array $images, int $max, string $hint, string $to, string $err): void {
    echo '<div class="field" data-images="', $max, '" data-envoi="', $to, '"><span class="label">', h($label), '</span><input type="hidden" name="', $name, '" value="', implode(',', array_column($images, 'id')), '"><ul class="thumbs">';
    foreach ($images as $i) echo '<li data-id="', $i['id'], '"><img src="', $i['src'], '" alt=""><div></div></li>';
    echo '</ul><label class="drop"><input type="file" accept="image/*"', $max > 1 ? ' multiple' : '', ' aria-label="', h($label), '"><strong>Choisir ou déposer une image</strong><span>', h($hint), '</span></label><div aria-live="polite" data-error></div>';
    if ($err) echo '<small class="err">', h($err), '</small>';
    echo '<noscript><small class="err">L\'envoi d\'images demande JavaScript.</small></noscript></div>';
}

/** Graphique en barres : pages vues par jour. */
function visit_chart(array $days, string $caption = 'Pages vues par jour'): void {
    $max = max(1, ...array_values($days));
    // Repère rond le plus proche au-dessus du maximum.
    $step = 10 ** floor(log10($max));
    $top = $max;
    foreach ([1, 2, 4, 5, 10] as $k) if ($k * $step >= $max && (fmod($k * $step, 2) == 0 || $k * $step == 1)) { $top = (int) ($k * $step); break; }
    $keys = array_keys($days); $n = count($keys);
    echo '<figure class="chart" data-chart><figcaption>', h($caption), '</figcaption><div class="plot">';
    foreach ($top === 1 ? [1] : [1, 0.5] as $k) echo '<span class="grid"', st('bottom:' . $k * 100 . '%'), '><i>', nb($top * $k), '</i></span>';
    foreach ($keys as $i => $d) echo '<button type="button" aria-label="', h(long_day($d) . ' : ' . $days[$d]), '" data-n="', nb($days[$d]), '" data-day="', h(long_day($d)), '" data-x="', round(min(86, max(14, ($i + 0.5) / $n * 100)), 2), '"><span', st('height:' . round($days[$d] / $top * 100, 2) . '%'), '></span></button>';
    echo '<div class="tip" hidden></div></div><div class="axis"><span>', day($keys[0], 'fr', true, false), '</span><span>', day($keys[intdiv($n, 2) - 1], 'fr', true, false), '</span><span>Aujourd\'hui</span></div><details><summary>Voir les chiffres</summary><table><thead><tr><th>Jour</th><th>Pages vues</th></tr></thead><tbody>';
    foreach (array_reverse($days) as $d => $c) echo '<tr><td>', h(long_day($d)), '</td><td>', nb($c), '</td></tr>';
    echo '</tbody></table></details></figure>';
}

/** Matrice d'un QR code : tableau de lignes de booléens. */
function qr_matrix(string $text): array {
    $o = new chillerlan\QRCode\QROptions(['eccLevel' => chillerlan\QRCode\Common\EccLevel::M, 'addQuietzone' => false]);
    return (new chillerlan\QRCode\QRCode($o))->addByteSegment($text)->getQRMatrix()->getBooleanMatrix();
}
function qr_svg(string $text): string {
    $m = qr_matrix($text);
    $d = '';
    foreach ($m as $y => $r) for ($x = 0, $n = count($r); $x < $n; $x++) if ($r[$x]) { $w = 1; while ($x + $w < $n && $r[$x + $w]) $w++; $d .= "M$x {$y}h{$w}v1h-{$w}z"; $x += $w - 1; }
    $n = count($m);
    return "<svg viewBox=\"0 0 $n $n\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"QR code\"><path fill=\"#fff\" d=\"M0 0h{$n}v{$n}H0z\"/><path fill=\"#000\" d=\"$d\"/></svg>";
}
