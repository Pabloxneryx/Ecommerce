<?php
declare(strict_types=1);

/** Œuvres d'illustration de la page d'accueil (fichiers dans public/demo). */
function demo_works(): array {
    $w = fn(int $id, string $f, int $x, int $y, string $title, string $tech, ?float $h, ?float $l, string $year, string $status, ?int $price) => ['id' => $id, 'title' => $title, 'technique' => $tech, 'year' => $year, 'height' => $h, 'width' => $l, 'depth' => null, 'price_cents' => $price, 'status' => $status,
        'images' => [['id' => $f, 'src' => "/demo/$f-m.jpg", 'large' => "/demo/$f-l.jpg", 'width' => $x, 'height' => $y]]];
    return [
        $w(1, 'ines-1', 1280, 1600, 'Marée basse', 'Huile sur toile', 100, 80, '2025', 'disponible', 180000),
        $w(2, 'tomas-1', 1600, 1200, 'Relevé nº 4', 'Eau-forte', 30, 40, '2024', 'disponible', 24000),
        $w(3, 'maud-1', 1200, 1600, 'Jardin de poche', 'Papiers découpés', 40, 30, '2025', 'vendue', null),
        $w(4, 'ines-2', 1600, 1280, 'Midi, volets clos', 'Huile sur toile', 80, 100, '2024', 'reservee', null),
        $w(5, 'maud-2', 1600, 1600, 'Conversation', 'Papiers découpés', 50, 50, '2025', 'disponible', 65000),
    ];
}
function artist_card(array $a): void { ?>
<a href="<?= h(site_url($a)) ?>" class="artist"><div class="cover"><?= $a['cover'] ? img($a['cover'], '') : '' ?></div><strong><?= h($a['name']) ?></strong><span><?= h(join_([$a['discipline'], $a['city']])) ?></span><span><?= plural((int) $a['works'], 'œuvre') ?></span></a>
<?php }

function home(): never {
    [$artists] = explore_artists([], 3);
    $nom = h(setting('nom')); $asso = h(asso());
    $faq = [
        'Qui peut créer un site ?' => "Les adhérents de " . asso() . " à jour de cotisation. L'association vous envoie une invitation personnelle, qui sert à ouvrir votre compte.",
        'Combien ça coûte ?' => 'Rien de plus que votre cotisation : le site est gratuit pour les adhérents, sans carte bancaire et sans commission sur vos ventes.',
        'Que devient mon site si ma cotisation se termine ?' => 'Il reste en ligne ' . setting('delai') . " jours, le temps de renouveler. Ensuite il est masqué au public, mais rien n'est effacé : il revient dès que l'association enregistre votre renouvellement.",
        'Est-ce que je garde mes droits ?' => "Oui. Vous restez propriétaire de vos œuvres et de vos images. Vous nous autorisez seulement à les afficher sur votre site et dans les pages Artistes, Œuvres et Expositions, tant qu'elles sont en ligne.",
        'Faut-il savoir faire un site ?' => "Non. Vous remplissez une fiche par œuvre et vous choisissez un thème, que vous pouvez ensuite ajuster. L'aperçu se met à jour pendant que vous réglez.",
        'Puis-je vendre mes œuvres ?' => 'Vous pouvez afficher un prix et un état : disponible, réservée, vendue ou hors vente. Les personnes intéressées vous écrivent depuis la fiche, et la vente se conclut directement entre vous.',
        'Quelles images envoyer ?' => "Des photos JPEG ou PNG, même lourdes : elles sont réduites à 2000 pixels avant l'envoi, et leurs données de localisation sont retirées.",
        'Et si je veux partir ?' => 'Vous mettez votre site hors ligne en un clic, et vous pouvez télécharger tous vos textes et vos images. La suppression du compte efface vos œuvres, vos images et vos messages.',
    ];
    page(setting('nom') . ", votre site d'artiste", function () use ($artists, $nom, $asso, $faq) {
        $demo = demo_works(); ?>
<section class="hero"><div class="wrap">
  <div class="hero-text">
    <h1>Vos œuvres méritent un mur à elles</h1>
    <p><?= $nom ?> héberge les sites des artistes de <?= $asso ?> : peintres, photographes, sculpteurs, graveurs. Accrochez vos œuvres, choisissez la couleur du mur, ouvrez au public.</p>
    <p class="actions"><a href="/inscription" class="btn">Créer mon site</a><a href="/oeuvres" class="btn ghost">Voir les œuvres</a></p>
    <p class="free">Gratuit pour les adhérents de <?= $asso ?>.<?php if (setting('lien_association')): ?> <a href="<?= h(setting('lien_association')) ?>">Découvrir l'association</a><?php endif ?></p>
  </div>
  <div class="hang"><?php foreach (array_slice($demo, 0, 3) as $w): ?><figure><?= img($w['images'][0], '', false) ?><figcaption><strong><?= h($w['title']) ?></strong><br><?= h($w['technique']) ?><br><?= h(size_of($w)) ?></figcaption></figure><?php endforeach ?></div>
</div></section>
<section class="wrap band">
  <h2>Essayez les thèmes</h2>
  <p class="lead"><?= count(THEMES) ?> thèmes pour les mêmes œuvres, et chacun se règle à votre goût. Ce sont ceux de votre futur site ; Camille Aubrac et ses œuvres sont fictives.</p>
  <div class="try" data-look><?php
        $look = theme_look('Grand bleu');
        look_picker($look, $demo, 'demo-');
        $site = $look + ['name' => 'Camille Aubrac', 'tagline' => "Peintures et papiers découpés, entre l'atelier et le bord de mer.", 'discipline' => 'Peinture', 'city' => 'Sète'];
        echo '<div class="preview" inert>'; site_frame($site, '', fn() => site_home($site, $demo, '')); echo '</div>'; ?></div>
</section>
<section class="wrap band">
  <h2>Tout ce qu'un site d'artiste doit savoir faire</h2>
  <dl class="can"><?php foreach ([
        'Une fiche complète par œuvre' => "Technique, dimensions, année, série, prix, état et jusqu'à huit vues de détail.",
        'Une adresse à votre nom' => 'Courte, facile à écrire sur un cartel ou une carte de visite.',
        'Votre démarche et votre parcours' => "Biographie, texte de démarche et liste d'expositions, classée par année.",
        'Les demandes au même endroit' => "Chaque message arrive avec l'œuvre concernée. Votre e-mail reste caché.",
        'Actualités et agenda' => "La vie de l'atelier sur votre site, et vos dates dans l'agenda commun. Les visiteurs peuvent vous suivre par e-mail.",
        'Cartels et portfolio à imprimer' => "Une étiquette par œuvre avec son QR code, et un dossier d'artiste en PDF.",
        "Certificats d'authenticité" => 'Un PDF à signer pour chaque œuvre vendue, avec un QR code qui permet de le vérifier.',
        'Français et anglais' => 'Une seconde version de votre site pour les galeries et collectionneurs étrangers.',
        'Une place dans la galerie commune' => 'Vos œuvres publiées apparaissent dans les pages Artistes et Œuvres, et peuvent rejoindre une exposition collective.',
        "Un brouillon tant qu'il le faut" => 'Personne ne voit votre site avant que vous ne le mettiez en ligne.',
    ] as $k => $v): ?><div><dt><?= h($k) ?></dt><dd><?= h($v) ?></dd></div><?php endforeach ?></dl>
</section>
<?php if ($artists): ?><section class="wrap band"><div class="head"><h2>Derniers artistes arrivés</h2><a href="/artistes">Tous les artistes</a></div><div class="artists"><?php foreach ($artists as $a) artist_card($a) ?></div></section><?php endif ?>
<section class="wrap band split"><h2>Questions fréquentes</h2><div><?php foreach ($faq as $k => $v): ?><details><summary><?= h($k) ?></summary><p><?= h($v) ?></p></details><?php endforeach ?></div></section>
<section class="final"><div class="wrap"><h2>Le mur est libre</h2><a href="/inscription" class="btn">Créer mon site</a></div></section><?php
    }, ['raw_title' => true, 'description' => setting('description')]);
}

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
    page('Artistes', function () use ($f, $list, $more) {
        echo '<div class="wrap page"><h1>Artistes</h1>';
        filter_form($f, '/artistes');
        if ($list) { echo '<div class="artists">'; foreach ($list as $a) artist_card($a); echo '</div>'; }
        else echo '<p class="empty">', $f['q'] !== '' || $f['discipline'] ? 'Aucun artiste ne correspond à cette recherche.' : 'Aucun site n\'est encore en ligne. <a href="/inscription">Ouvrez le premier</a>.', '</p>';
        pager(['q' => $f['q'], 'discipline' => $f['discipline']], $f['page'], $more, '/artistes');
        echo '</div>';
    }, ['description' => 'Les artistes visuels hébergés, par discipline et par ville.']);
}
function artworks(): never {
    $f = filters();
    [$list, $more] = explore_works($f);
    page('Œuvres', function () use ($f, $list, $more) {
        echo '<div class="wrap page"><h1>Œuvres</h1>';
        filter_form($f, '/oeuvres', true);
        if ($list) {
            echo '<div class="wall">';
            foreach ($list as $w) echo '<a href="', h(site_url($w) . work_path($w)), '">', $w['images'] ? img($w['images'][0], $w['title']) : '', '<strong>', h($w['title']), '</strong><span>', h($w['artist']), '</span>', work_deal($w) ? '<span>' . h(work_deal($w)) . '</span>' : '', '</a>';
            echo '</div>';
        } else echo '<p class="empty">', $f['q'] !== '' || $f['discipline'] || $f['dispo'] ? 'Aucune œuvre ne correspond à cette recherche.' : 'Aucune œuvre n\'est encore en ligne. <a href="/inscription">Accrochez la première</a>.', '</p>';
        pager(['q' => $f['q'], 'discipline' => $f['discipline'], 'dispo' => $f['dispo'] ? '1' : ''], $f['page'], $more, '/oeuvres');
        echo '</div>';
    }, ['description' => 'Peintures, estampes, photographies, sculptures : les œuvres de tous les artistes hébergés.']);
}
function shows(): never {
    $list = array_filter(collectives(), fn($c) => $c['works'] > 0);
    page('Expositions', function () use ($list) {
        echo '<div class="wrap page"><h1>Expositions</h1><p class="lead">Des œuvres de plusieurs artistes, réunies par ', h(asso()), '.</p>';
        if (!$list) echo '<p class="empty">Aucune exposition en ce moment. <a href="/oeuvres">Voir toutes les œuvres</a></p>';
        echo '<div class="posters">';
        foreach ($list as $c) {
            $l = theme_look($c['theme']); [, $bg, $ink] = PALETTES[$l['palette']];
            echo '<a href="/expositions/', $c['slug'], '"', st("background:$bg;color:$ink;font-family:" . font_var($l['font'])), '><strong>', h($c['title']), '</strong><span>', plural((int) $c['works'], 'œuvre'), '</span></a>';
        }
        echo '</div></div>';
    }, ['description' => 'Expositions collectives en ligne composées par ' . asso() . '.']);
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
    $lead = 'Expositions, vernissages et portes ouvertes des artistes de ' . asso() . '.';
    page('Agenda', function () use ($lead) {
        $e = agenda();
        echo '<div class="wrap page"><h1>Agenda</h1><p class="lead">', h($lead), '</p>';
        if ($e) event_list($e, 'fr', fn($x) => '<p>' . ($x['slug'] ? '<a href="' . h(site_url($x)) . '">' . h($x['artist']) . '</a>' : h(asso(true))) . '</p>');
        else echo "<p class=\"empty\">Aucune date à venir pour l'instant.</p>";
        echo '</div>';
    }, ['description' => $lead]);
}

function certificate_search(): never {
    if ($c = read_code(get('code'))) redirect("/certificat/$c");
    narrow('Vérifier un certificat', function () { ?>
<p class="lead">Saisissez le numéro inscrit sous le QR code.</p>
<form class="form"><div class="field"><label for="code">Numéro du certificat</label><input id="code" name="code" required maxlength="20" placeholder="ABCD-EFGH-JKLM" autocapitalize="characters" autocomplete="off" spellcheck="false"></div><button class="btn">Vérifier</button></form><?php
    }, ['description' => "Vérifiez un certificat d'authenticité à partir de son numéro."]);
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
    narrow('Signaler un contenu', function () use ($f) {
        if ($f->ok) { echo '<p class="notice ok" role="status">', h($f->ok), '</p>'; return; }
        echo '<p class="lead">Œuvre copiée, contenu illégal, usurpation : dites-nous ce qui ne va pas et sur quelle page.</p>';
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
/** Désinscription en un clic des messageries (en-tête List-Unsubscribe). */
function one_click_unsubscribe(): never {
    if (method() !== 'POST') redirect('/suivre?fin=1&jeton=' . rawurlencode(get('jeton')));
    run('DELETE FROM followers WHERE token = ?', [get('jeton')]);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Désinscription enregistrée.');
}

function legal(string $p): never {
    $nom = setting('nom'); $a = asso(); $A = asso(true); $mail = setting('legal_email'); $d = setting('delai');
    $pages = [
        'mentions' => ['Mentions légales', [
            'Éditeur' => setting('legal_editeur') . "\n" . setting('legal_adresse') . "\n" . $mail,
            'Direction de la publication' => setting('legal_directeur'),
            'Hébergeur' => setting('legal_hebergeur'),
            'Contenus des artistes' => 'Chaque artiste est responsable des œuvres et des textes publiés sur son site. Pour signaler un contenu, utilisez la page « Signaler un contenu ».',
        ]],
        'conditions' => ["Conditions d'utilisation", [
            'Le service' => "$nom permet aux artistes visuels de créer et d'héberger un site présentant leurs œuvres.",
            'Accès réservé aux adhérents' => "Le service est gratuit et réservé aux adhérents de $a à jour de cotisation. Aucune commission n'est prélevée sur les ventes.",
            'Fin de cotisation' => "Le site reste en ligne $d jours après la fin de cotisation, puis il est masqué au public. L'artiste garde l'accès à son espace et le site revient en ligne après le renouvellement.",
            'Vos œuvres restent les vôtres' => "Vous conservez tous vos droits. Vous autorisez $nom à stocker, redimensionner et afficher vos images et vos textes sur votre site et dans les pages Artistes, Œuvres, Agenda et Expositions, y compris dans des expositions collectives en ligne composées par l'association, uniquement pour faire fonctionner le service et tant qu'ils sont en ligne.",
            'Ce que vous publiez' => "Vous garantissez être l'auteur des œuvres présentées ou disposer des droits nécessaires. Les contenus illégaux, contrefaisants ou haineux sont interdits. Un contenu ou un site qui enfreint ces règles peut être masqué ; vous pouvez contester cette décision en nous écrivant.",
            'Ventes' => "Les prix affichés sont indiqués par les artistes. Les ventes se concluent directement entre l'artiste et l'acheteur ; $nom n'y participe pas.",
            "Certificats d'authenticité" => "Les certificats sont établis par les artistes, sous leur seule responsabilité. Ni $nom ni $a n'expertisent les œuvres. La page de vérification confirme seulement qu'un certificat a été émis depuis le compte de l'artiste, et s'il a été annulé. Elle reste en ligne après la fin de cotisation, tant que l'artiste garde son compte.",
            "Fin d'utilisation" => 'Vous pouvez télécharger vos données et supprimer votre compte à tout moment depuis votre espace. Vos données sont alors effacées du site, puis des sauvegardes sous 30 jours.',
        ] + (setting('conditions_plus') ? ['Précisions' => setting('conditions_plus')] : [])],
        'confidentialite' => ['Confidentialité', [
            'Données des artistes' => "E-mail, mot de passe (enregistré sous forme chiffrée irréversible), contenus du site. Elles servent à fournir le service et sont conservées jusqu'à la suppression du compte.",
            'Données des adhérents' => "Nom, e-mail et date de fin de cotisation, transmis par $a pour ouvrir et maintenir l'accès au service.",
            'Données des visiteurs' => "Les messages envoyés depuis un site (nom, e-mail, texte) sont transmis à l'artiste concerné et conservés jusqu'à ce qu'il les supprime. Les signalements sont conservés un an après leur traitement.",
            'Cookies' => "Deux cookies, posés seulement à la connexion d'un artiste ou de l'équipe : l'un garde la session ouverte, l'autre reconnaît l'appareil pour prévenir en cas de connexion inhabituelle. Aucun traceur publicitaire, aucun cookie de mesure d'audience, aucun cookie pour les visiteurs.",
            'Mesure des visites' => 'Nous comptons les pages vues par jour pour chaque site, sans cookie et sans profil. Pour ne pas compter deux fois la même personne, une empreinte de son adresse IP, différente chaque jour, est gardée 24 heures environ.',
            'Abonnés aux actualités' => "L'adresse e-mail des personnes qui suivent un artiste sert uniquement à leur envoyer ses actualités, après confirmation. Chaque message contient un lien de désinscription, qui efface l'adresse. L'artiste voit le nombre d'abonnés, pas leurs adresses.",
            "Certificats d'authenticité" => "L'artiste peut inscrire le nom de l'acquéreur sur un certificat, avec son accord. Ce nom figure sur le PDF et dans l'espace de l'artiste, jamais sur la page publique de vérification.",
            'Vidéos' => "Les vidéos sont lues chez YouTube ou Vimeo. Rien n'est chargé chez eux avant que vous ne lanciez la lecture ; ils appliquent ensuite leurs propres règles.",
            'Sécurité des comptes' => "Les connexions et les actions de l'équipe sont inscrites dans un journal avec l'adresse IP, conservé douze mois. Pour les visiteurs, une empreinte de l'adresse IP limite les envois répétés ; l'adresse elle-même n'est pas enregistrée par l'application.",
            'E-mails envoyés' => 'Le contenu des e-mails envoyés par le site est effacé après 30 jours, leur trace (destinataire, objet, date) après 90 jours.',
            'Sauvegardes' => 'Une copie de la base de données est gardée 30 jours au plus.',
            'Vos droits' => "Vous pouvez accéder à vos données, les corriger, les effacer ou vous opposer à leur traitement en écrivant à l'éditeur ($mail), et saisir la CNIL.",
        ] + (setting('confidentialite_plus') ? ['Précisions' => setting('confidentialite_plus')] : [])],
    ];
    narrow($pages[$p][0], function () use ($pages, $p) { foreach ($pages[$p][1] as $k => $v) echo '<section><h2>', h($k), '</h2><p class="pre">', h($v), '</p></section>'; });
}

function robots(): never {
    header('Content-Type: text/plain; charset=utf-8');
    exit(setting('masquer_moteurs') === '1' ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nDisallow: /espace\nDisallow: /reinitialiser\nDisallow: /connexion\n\nSitemap: " . url('/sitemap.xml') . "\n");
}
function sitemap(): never {
    $u = array_map(fn($p) => url($p), ['', '/artistes', '/oeuvres', '/expositions', '/agenda', '/inscription']);
    foreach (rows('SELECT s.slug, s.subdomain FROM sites s WHERE ' . sql_public()) as $s) array_push($u, site_url($s), site_url($s) . '/a-propos');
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
