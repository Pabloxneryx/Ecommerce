<?php
declare(strict_types=1);

// Pages modifiables depuis l'administration. Une page est une suite de blocs ; aucun HTML n'est jamais saisi ni enregistré.

/** Champs : nom => [libellé, sorte, longueur, aide]. Sortes : ligne, riche, images, lien, video, cote. */
const F_TITRE = ['Titre', 'ligne', 160]; const F_TEXTE = ['Texte', 'riche', 10000];
const F_BOUTON = ['bouton' => ['Bouton', 'ligne', 60], 'lien' => ['Lien du bouton', 'lien', 300]];
const F_ALT = ['Description de l\'image', 'ligne', 200, 'Lue à voix haute aux personnes aveugles.'];
const BLOCKS = [
    'intro' => ['Introduction', ['texte' => F_TEXTE]],
    'titre' => ['Titre de partie', ['titre' => F_TITRE]],
    'texte' => ['Texte', ['texte' => F_TEXTE]],
    'image' => ['Image', ['images' => ['Image', 'images', 1], 'alt' => F_ALT, 'legende' => ['Légende', 'ligne', 200]]],
    'duo' => ['Image et texte côte à côte', ['images' => ['Image', 'images', 1], 'alt' => F_ALT, 'cote' => ['Place de l\'image', 'cote', 10], 'titre' => F_TITRE, 'texte' => F_TEXTE]],
    'galerie' => ['Galerie d\'images', ['images' => ['Images', 'images', 12]]],
    'bouton' => ['Bouton', F_BOUTON + ['bouton2' => ['Second bouton', 'ligne', 60], 'lien2' => ['Lien du second bouton', 'lien', 300]]],
    'point' => ['Point fort', ['titre' => F_TITRE, 'texte' => F_TEXTE]],
    'question' => ['Question et réponse', ['titre' => ['Question', 'ligne', 160], 'texte' => ['Réponse', 'riche', 10000]]],
    'video' => ['Vidéo', ['titre' => F_TITRE, 'video' => ['Lien YouTube ou Vimeo', 'video', 300]]],
    'bandeau' => ['Bandeau de couleur', ['titre' => F_TITRE] + F_BOUTON],
    'artistes' => ['Derniers artistes arrivés', ['titre' => F_TITRE]],
    'oeuvres' => ['Dernières œuvres', ['titre' => F_TITRE]],
    'agenda' => ['Prochaines dates', ['titre' => F_TITRE]],
    'themes' => ['Essai des thèmes', ['titre' => F_TITRE, 'texte' => F_TEXTE]],
    'entete' => ['En-tête de l\'accueil', ['titre' => F_TITRE, 'texte' => F_TEXTE] + F_BOUTON + ['bouton2' => ['Second bouton', 'ligne', 60], 'lien2' => ['Lien du second bouton', 'lien', 300], 'note' => ['Texte sous les boutons', 'riche', 500], 'images' => ['Images accrochées', 'images', 3, 'Trois images. Sans choix de votre part, des œuvres fictives sont affichées.']]],
];
/** Repères remplacés à l'affichage par les réglages. */
const MARKS = ['nom' => 'nom', 'delai' => 'delai', 'editeur' => 'legal_editeur', 'adresse' => 'legal_adresse', 'contact' => 'legal_email', 'directeur' => 'legal_directeur', 'hebergeur' => 'legal_hebergeur'];
/** Pages d'origine : clé => [adresse, usage]. */
const BUILT_IN = ['accueil' => ['/', ''], 'artistes' => ['/artistes', 'La recherche et la liste des artistes s\'affichent après vos blocs.'], 'oeuvres' => ['/oeuvres', 'La recherche et les œuvres s\'affichent après vos blocs.'], 'expositions' => ['/expositions', 'Les affiches des expositions s\'affichent après vos blocs.'],
    'agenda' => ['/agenda', 'Les dates s\'affichent après vos blocs.'], 'inscription' => ['/inscription', 'Le formulaire s\'affiche après vos blocs.'], 'certificat' => ['/certificat', 'Le champ de recherche s\'affiche après vos blocs.'], 'contact' => ['/contact', 'Le formulaire s\'affiche après vos blocs.'], 'guide' => ['/espace/guide', 'Affichée dans l\'espace de chaque artiste, sous « Aide ».'], 'signaler' => ['/signaler', 'Le formulaire s\'affiche après vos blocs.'],
    'conditions' => ['/legal/conditions', ''], 'confidentialite' => ['/legal/confidentialite', 'Ce texte décrit ce que fait vraiment le site : gardez-le exact.'], 'mentions' => ['/legal/mentions', 'Les informations de l\'éditeur se changent dans Réglages, Textes légaux.']];

function default_page(string $slug): array {
    $one = fn(string $title, string $text, string $desc = '') => [$title, $desc, $text ? [['type' => 'intro', 'texte' => $text]] : []];
    [$title, $desc, $blocks] = match ($slug) {
        'accueil' => ["{nom}, votre site d'artiste", setting('description'), [
        ['type' => 'entete', 'titre' => 'Vos œuvres méritent un mur à elles', 'texte' => '{nom} héberge les sites des artistes de {association} : peintres, photographes, sculpteurs, graveurs. Accrochez vos œuvres, choisissez la couleur du mur, ouvrez au public.', 'bouton' => 'Créer mon site', 'lien' => '/inscription', 'bouton2' => 'Voir les œuvres', 'lien2' => '/oeuvres',
            'note' => 'Gratuit pour les adhérents de {association}.' . (setting('lien_association') ? ' [Découvrir l\'association](' . setting('lien_association') . ')' : '')],
        ['type' => 'themes', 'titre' => 'Essayez les thèmes', 'texte' => count(THEMES) . ' thèmes pour les mêmes œuvres, et chacun se règle à votre goût. Ce sont ceux de votre futur site ; Camille Aubrac et ses œuvres sont fictives.'],
        ['type' => 'titre', 'titre' => "Tout ce qu'un site d'artiste doit savoir faire"],
        ['type' => 'point', 'titre' => 'Une fiche complète par œuvre', 'texte' => "Technique, dimensions, année, série, prix, état et jusqu'à huit vues de détail."],
        ['type' => 'point', 'titre' => 'Une adresse à votre nom', 'texte' => 'Courte, facile à écrire sur un cartel ou une carte de visite.'],
        ['type' => 'point', 'titre' => 'Votre démarche et votre parcours', 'texte' => "Biographie, texte de démarche et liste d'expositions, classée par année."],
        ['type' => 'point', 'titre' => 'Les demandes au même endroit', 'texte' => "Chaque message arrive avec l'œuvre concernée. Votre e-mail reste caché."],
        ['type' => 'point', 'titre' => 'Actualités et agenda', 'texte' => "La vie de l'atelier sur votre site, et vos dates dans l'agenda commun. Les visiteurs peuvent vous suivre par e-mail."],
        ['type' => 'point', 'titre' => 'Cartels et portfolio à imprimer', 'texte' => "Une étiquette par œuvre avec son QR code, et un dossier d'artiste en PDF."],
        ['type' => 'point', 'titre' => "Certificats d'authenticité", 'texte' => 'Un PDF à signer pour chaque œuvre vendue, avec un QR code qui permet de le vérifier.'],
        ['type' => 'point', 'titre' => 'Français et anglais', 'texte' => 'Une seconde version de votre site pour les galeries et collectionneurs étrangers.'],
        ['type' => 'point', 'titre' => 'Une place dans la galerie commune', 'texte' => 'Vos œuvres publiées apparaissent dans les pages Artistes et Œuvres, et peuvent rejoindre une exposition collective.'],
        ['type' => 'point', 'titre' => "Un brouillon tant qu'il le faut", 'texte' => 'Personne ne voit votre site avant que vous ne le mettiez en ligne.'],
        ['type' => 'artistes', 'titre' => 'Derniers artistes arrivés'],
        ['type' => 'titre', 'titre' => 'Questions fréquentes'],
        ['type' => 'question', 'titre' => 'Qui peut créer un site ?', 'texte' => "Les adhérents de {association} à jour de cotisation. L'association vous envoie une invitation personnelle, qui sert à ouvrir votre compte."],
        ['type' => 'question', 'titre' => 'Combien ça coûte ?', 'texte' => 'Rien de plus que votre cotisation : le site est gratuit pour les adhérents, sans carte bancaire et sans commission sur vos ventes.'],
        ['type' => 'question', 'titre' => 'Que devient mon site si ma cotisation se termine ?', 'texte' => "Il reste en ligne {delai} jours, le temps de renouveler. Ensuite il est masqué au public, mais rien n'est effacé : il revient dès que l'association enregistre votre renouvellement."],
        ['type' => 'question', 'titre' => 'Est-ce que je garde mes droits ?', 'texte' => "Oui. Vous restez propriétaire de vos œuvres et de vos images. Vous nous autorisez seulement à les afficher sur votre site et dans les pages Artistes, Œuvres et Expositions, tant qu'elles sont en ligne."],
        ['type' => 'question', 'titre' => 'Faut-il savoir faire un site ?', 'texte' => "Non. Vous remplissez une fiche par œuvre et vous choisissez un thème, que vous pouvez ensuite ajuster. L'aperçu se met à jour pendant que vous réglez."],
        ['type' => 'question', 'titre' => 'Puis-je vendre mes œuvres ?', 'texte' => 'Vous pouvez afficher un prix et un état : disponible, réservée, vendue ou hors vente. Les personnes intéressées vous écrivent depuis la fiche, et la vente se conclut directement entre vous.'],
        ['type' => 'question', 'titre' => 'Quelles images envoyer ?', 'texte' => "Des photos JPEG ou PNG, même lourdes : elles sont réduites à 2000 pixels avant l'envoi, et leurs données de localisation sont retirées."],
        ['type' => 'question', 'titre' => 'Et si je veux partir ?', 'texte' => 'Vous mettez votre site hors ligne en un clic, et vous pouvez télécharger tous vos textes et vos images. La suppression du compte efface vos œuvres, vos images et vos messages.'],
        ['type' => 'bandeau', 'titre' => 'Le mur est libre', 'bouton' => 'Créer mon site', 'lien' => '/inscription'],
        ]],
        'artistes' => $one('Artistes', '', "Les artistes de {association} et leurs sites."),
        'oeuvres' => $one('Œuvres', '', "Les œuvres des artistes de {association}."),
        'expositions' => $one('Expositions', 'Des œuvres de plusieurs artistes, réunies par {association}.', 'Expositions collectives en ligne composées par {association}.'),
        'agenda' => $one('Agenda', 'Expositions, vernissages et portes ouvertes des artistes de {association}.', 'Expositions, vernissages et portes ouvertes des artistes de {association}.'),
        'inscription' => $one('Créer mon site', '{nom} est gratuit et réservé aux adhérents de {association} à jour de cotisation.' . (setting('lien_association') ? ' [Voir le site de l\'association](' . setting('lien_association') . ')' : '') . ' Votre site reste un brouillon tant que vous ne le mettez pas en ligne.'),
        'certificat' => $one('Vérifier un certificat', 'Saisissez le numéro inscrit sous le QR code.', "Vérifiez un certificat d'authenticité à partir de son numéro."),
        'signaler' => $one('Signaler un contenu', 'Œuvre copiée, contenu illégal, usurpation : dites-nous ce qui ne va pas et sur quelle page.'),
        'contact' => $one('Contact', 'Une question sur {association}, une invitation perdue, un projet ? Écrivez-nous. Pour joindre un artiste, passez par son site.', 'Écrire à {association}.'),
        'guide' => ['Bien démarrer', '', [
            ['type' => 'intro', 'texte' => 'De la première photo à la mise en ligne, comptez une petite heure. Votre site reste un brouillon tant que vous ne l\'ouvrez pas.'],
            ['type' => 'titre', 'titre' => '1. Photographiez vos œuvres'],
            ['type' => 'texte', 'texte' => "- Placez-vous à la lumière du jour, sans soleil direct ni flash\n- Tenez l'appareil bien en face, au centre de l'œuvre\n- Recadrez au bord de la toile ou du papier\n- Ajoutez un détail ou une vue d'ensemble : jusqu'à huit images par œuvre\n\nUn téléphone récent suffit. Vous pouvez envoyer la photo d'origine, elle est réduite toute seule."],
            ['type' => 'titre', 'titre' => '2. Accrochez une première œuvre'],
            ['type' => 'texte', 'texte' => "Dans [Œuvres](/espace), choisissez « Ajouter une œuvre ». Une image et un titre suffisent ; la technique, les dimensions, l'année et le prix peuvent venir plus tard. Trois à cinq œuvres font déjà un bel accrochage. Les flèches de la liste changent leur ordre."],
            ['type' => 'titre', 'titre' => '3. Présentez-vous et choisissez un thème'],
            ['type' => 'texte', 'texte' => "Tout est dans [Apparence et textes](/espace/site). Écrivez une phrase d'accueil et quelques lignes de biographie, puis essayez les thèmes : l'aperçu change aussitôt. Vos expositions se notent dans [Parcours](/espace/parcours)."],
            ['type' => 'titre', 'titre' => '4. Mettez votre site en ligne'],
            ['type' => 'texte', 'texte' => "Regardez l'aperçu, puis choisissez « Mettre en ligne » en haut de votre espace. Vous pouvez revenir au brouillon à tout moment, et continuer à modifier un site ouvert."],
            ['type' => 'titre', 'titre' => 'Ensuite'],
            ['type' => 'question', 'titre' => 'Comment vais-je recevoir les demandes ?', 'texte' => "Les visiteurs vous écrivent depuis votre site. Le message arrive par e-mail et dans [Messages](/espace/messages). Répondez directement à l'e-mail : votre adresse n'est visible qu'à partir de là."],
            ['type' => 'question', 'titre' => 'Comment annoncer une exposition ?', 'texte' => "Ajoutez-la dans [Agenda](/espace/agenda) : elle paraît sur votre site et dans l'agenda commun. Une [actualité](/espace/actualites) peut aussi partir par e-mail aux personnes qui vous suivent."],
            ['type' => 'question', 'titre' => 'Que puis-je imprimer ?', 'texte' => "Des cartels avec QR code et un portfolio en PDF, depuis [Imprimer](/espace/imprimer)."],
            ['type' => 'question', 'titre' => 'Comment faire un certificat pour une œuvre vendue ?', 'texte' => "Dans [Certificats](/espace/certificats), choisissez l'œuvre et remplissez la fiche. Imprimez le PDF, signez-le et remettez-le à l'acheteur. Son QR code permet de vérifier que le certificat vient bien de vous."],
            ['type' => 'question', 'titre' => 'Et si ma cotisation se termine ?', 'texte' => "Votre site reste ouvert {delai} jours, puis il est masqué. Rien n'est effacé : il revient dès que votre renouvellement est enregistré."],
            ['type' => 'question', 'titre' => 'Je suis bloqué, qui peut m\'aider ?', 'texte' => '[Écrivez à l\'association](/contact) en décrivant ce que vous vouliez faire et ce qui s\'affiche.'],
        ]],
        'mentions' => ['Mentions légales', '', [
            ['type' => 'titre', 'titre' => 'Éditeur'], ['type' => 'texte', 'texte' => "{editeur}\n{adresse}\n{contact}"],
            ['type' => 'titre', 'titre' => 'Direction de la publication'], ['type' => 'texte', 'texte' => '{directeur}'],
            ['type' => 'titre', 'titre' => 'Hébergeur'], ['type' => 'texte', 'texte' => '{hebergeur}'],
            ['type' => 'titre', 'titre' => 'Contenus des artistes'], ['type' => 'texte', 'texte' => 'Chaque artiste est responsable des œuvres et des textes publiés sur son site. Pour signaler un contenu, utilisez la page « Signaler un contenu ».'],
        ]],
        'conditions' => ["Conditions d'utilisation", '', [
            ['type' => 'titre', 'titre' => 'Le service'], ['type' => 'texte', 'texte' => "{nom} permet aux artistes visuels de créer et d'héberger un site présentant leurs œuvres."],
            ['type' => 'titre', 'titre' => 'Accès réservé aux adhérents'], ['type' => 'texte', 'texte' => "Le service est gratuit et réservé aux adhérents de {association} à jour de cotisation. Aucune commission n'est prélevée sur les ventes."],
            ['type' => 'titre', 'titre' => 'Fin de cotisation'], ['type' => 'texte', 'texte' => "Le site reste en ligne {delai} jours après la fin de cotisation, puis il est masqué au public. L'artiste garde l'accès à son espace et le site revient en ligne après le renouvellement."],
            ['type' => 'titre', 'titre' => 'Vos œuvres restent les vôtres'], ['type' => 'texte', 'texte' => "Vous conservez tous vos droits. Vous autorisez {nom} à stocker, redimensionner et afficher vos images et vos textes sur votre site et dans les pages Artistes, Œuvres, Agenda et Expositions, y compris dans des expositions collectives en ligne composées par l'association, uniquement pour faire fonctionner le service et tant qu'ils sont en ligne."],
            ['type' => 'titre', 'titre' => 'Ce que vous publiez'], ['type' => 'texte', 'texte' => "Vous garantissez être l'auteur des œuvres présentées ou disposer des droits nécessaires. Les contenus illégaux, contrefaisants ou haineux sont interdits. Un contenu ou un site qui enfreint ces règles peut être masqué ; vous pouvez contester cette décision en nous écrivant."],
            ['type' => 'titre', 'titre' => 'Ventes'], ['type' => 'texte', 'texte' => "Les prix affichés sont indiqués par les artistes. Les ventes se concluent directement entre l'artiste et l'acheteur ; {nom} n'y participe pas."],
            ['type' => 'titre', 'titre' => "Certificats d'authenticité"], ['type' => 'texte', 'texte' => "Les certificats sont établis par les artistes, sous leur seule responsabilité. Ni {nom} ni {association} n'expertisent les œuvres. La page de vérification confirme seulement qu'un certificat a été émis depuis le compte de l'artiste, et s'il a été annulé. Elle reste en ligne après la fin de cotisation, tant que l'artiste garde son compte."],
            ['type' => 'titre', 'titre' => "Fin d'utilisation"], ['type' => 'texte', 'texte' => 'Vous pouvez télécharger vos données et supprimer votre compte à tout moment depuis votre espace. Vos données sont alors effacées du site, puis des sauvegardes sous 30 jours.'],
        ]],
        'confidentialite' => ['Confidentialité', '', [
            ['type' => 'titre', 'titre' => 'Données des artistes'], ['type' => 'texte', 'texte' => "E-mail, mot de passe (enregistré sous forme chiffrée irréversible), contenus du site. Elles servent à fournir le service et sont conservées jusqu'à la suppression du compte."],
            ['type' => 'titre', 'titre' => 'Données des adhérents'], ['type' => 'texte', 'texte' => "Nom, e-mail et date de fin de cotisation, transmis par {association} pour ouvrir et maintenir l'accès au service. L'adresse sert aussi à envoyer les relances et les annonces de l'association ; chaque annonce contient un lien pour ne plus en recevoir."],
            ['type' => 'titre', 'titre' => 'Données des visiteurs'], ['type' => 'texte', 'texte' => "Les messages envoyés depuis un site (nom, e-mail, texte) sont transmis à l'artiste concerné et conservés jusqu'à ce qu'il les supprime. Les signalements et les messages envoyés à l'association depuis la page Contact sont conservés un an après leur traitement."],
            ['type' => 'titre', 'titre' => 'Cookies'], ['type' => 'texte', 'texte' => "Deux cookies, posés seulement à la connexion d'un artiste ou de l'équipe : l'un garde la session ouverte, l'autre reconnaît l'appareil pour prévenir en cas de connexion inhabituelle. Aucun traceur publicitaire, aucun cookie de mesure d'audience, aucun cookie pour les visiteurs."],
            ['type' => 'titre', 'titre' => 'Mesure des visites'], ['type' => 'texte', 'texte' => 'Nous comptons les pages vues par jour pour chaque site, sans cookie et sans profil. Pour ne pas compter deux fois la même personne, une empreinte de son adresse IP, différente chaque jour, est gardée 24 heures environ.'],
            ['type' => 'titre', 'titre' => 'Abonnés aux actualités'], ['type' => 'texte', 'texte' => "L'adresse e-mail des personnes qui suivent un artiste sert uniquement à leur envoyer ses actualités, après confirmation. Chaque message contient un lien de désinscription, qui efface l'adresse. L'artiste voit le nombre d'abonnés, pas leurs adresses."],
            ['type' => 'titre', 'titre' => "Certificats d'authenticité"], ['type' => 'texte', 'texte' => "L'artiste peut inscrire le nom de l'acquéreur sur un certificat, avec son accord. Ce nom figure sur le PDF et dans l'espace de l'artiste, jamais sur la page publique de vérification."],
            ['type' => 'titre', 'titre' => 'Vidéos'], ['type' => 'texte', 'texte' => "Les vidéos sont lues chez YouTube ou Vimeo. Rien n'est chargé chez eux avant que vous ne lanciez la lecture ; ils appliquent ensuite leurs propres règles."],
            ['type' => 'titre', 'titre' => 'Sécurité des comptes'], ['type' => 'texte', 'texte' => "Les connexions et les actions de l'équipe sont inscrites dans un journal avec l'adresse IP, conservé douze mois. Pour les visiteurs, une empreinte de l'adresse IP limite les envois répétés ; l'adresse elle-même n'est pas enregistrée par l'application."],
            ['type' => 'titre', 'titre' => 'E-mails envoyés'], ['type' => 'texte', 'texte' => 'Le contenu des e-mails envoyés par le site est effacé après 30 jours, leur trace (destinataire, objet, date) après 90 jours.'],
            ['type' => 'titre', 'titre' => 'Sauvegardes'], ['type' => 'texte', 'texte' => 'Les copies de la base de données et les images effacées sont gardées 30 jours au plus.'],
            ['type' => 'titre', 'titre' => 'Vos droits'], ['type' => 'texte', 'texte' => "Vous pouvez accéder à vos données, les corriger, les effacer ou vous opposer à leur traitement en écrivant à l'éditeur ({contact}), et saisir la CNIL."],
        ]],
        default => ['', '', []],
    };
    return ['slug' => $slug, 'title' => $title, 'description' => $desc, 'blocks' => $blocks, 'published' => 1, 'menu' => '', 'position' => 0, 'revision' => 0, 'updated_at' => null, 'updated_by' => ''];
}
/** Une page, modifiée ou d'origine. */
function content(string $slug): ?array {
    if (pages_ready() && $p = row('SELECT * FROM pages WHERE slug = ?', [$slug])) return ['blocks' => json_decode($p['blocks'], true) ?: []] + $p;
    return isset(BUILT_IN[$slug]) ? default_page($slug) : null;
}
/** Les tables des pages existent-elles ? Non juste après une mise à jour des fichiers, tant que la base n'a pas suivi. */
function db_ready(int $v): bool { return (int) setting('schema') >= $v; }
function pages_ready(): bool { return db_ready(2); }
/** Remplace les repères comme {association} par les réglages. */
function fill(string $s): string {
    static $m = null;
    if ($m === null) { $m = ['{association}' => asso(), '{Association}' => asso(true)]; foreach (MARKS as $k => $v) $m['{' . $k . '}'] = setting($v); }
    return strtr($s, $m);
}
function menu_pages(string $where): array {
    static $all = null;
    $all ??= !pages_ready() ? [] : rows("SELECT slug, title, menu FROM pages WHERE published = 1 AND menu <> '' ORDER BY position, id");
    return array_filter($all, fn($p) => in_array($p['menu'], [$where, 'deux'], true));
}

/** Lien accepté : page du site, ancre, e-mail ou adresse web. Jamais « javascript: ». Renvoie null sinon. */
function safe_link(string $v): ?string {
    $v = trim($v);
    if (preg_match('~^(/(?![/\\\\])|#)[^\s<>"\'\\\\]*$~Du', $v)) return $v;
    if (preg_match('~^mailto:([^?\s]+)$~Di', $v, $m)) return filter_var($m[1], FILTER_VALIDATE_EMAIL) ? $v : null;
    if (filter_var($v, FILTER_VALIDATE_EMAIL)) return "mailto:$v";
    return http_url($v);
}
/** Texte mis en forme : **gras**, __italique__, [lien](adresse), « - » pour une liste, « ## » pour un intertitre. */
function rich(string $s, string $class = ''): string {
    $inline = function (string $x): string {
        $x = h($x); // Tout est échappé d'abord ; seules les balises ci-dessous sont ajoutées ensuite.
        // Les adresses sont mises de côté : « ** » ou « __ » dans un lien n'est pas une mise en forme.
        $links = [];
        $x = (string) preg_replace_callback('~\[([^\[\]\n]{1,300})\]\(([^()\s]{1,400})\)~u', function ($m) use (&$links) {
            $u = safe_link(html_entity_decode($m[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if (!$u) return $m[1];
            $links[] = '<a href="' . h($u) . '">';
            return "\x01" . (count($links) - 1) . "\x02{$m[1]}\x03";
        }, str_replace(["\x01", "\x02", "\x03"], '', $x));
        $x = (string) preg_replace('~\*\*(?=\S)([^\n]+?)(?<=\S)\*\*~u', '<strong>$1</strong>', $x);
        $x = (string) preg_replace('~(?<![\w/])__(?=\S)([^\n]+?)(?<=\S)__(?!\w)~u', '<em>$1</em>', $x);
        return str_replace("\x03", '</a>', (string) preg_replace_callback('~\x01(\d+)\x02~', fn($m) => $links[(int) $m[1]] ?? '', $x));
    };
    $out = ''; $list = []; $par = []; $c = $class ? " class=\"$class\"" : '';
    $flush = function () use (&$out, &$list, &$par, $inline, $c) {
        if ($list) $out .= '<ul><li>' . implode('</li><li>', array_map($inline, $list)) . '</li></ul>';
        if ($par) $out .= "<p$c>" . implode('<br>', array_map($inline, $par)) . '</p>';
        $list = $par = [];
    };
    foreach (explode("\n", fill($s)) as $l) {
        $l = trim($l);
        if ($l === '') $flush();
        elseif (preg_match('~^## +(.+)$~u', $l, $m)) { $flush(); $out .= '<h3>' . $inline($m[1]) . '</h3>'; }
        elseif (preg_match('~^- +(.+)$~u', $l, $m)) { if ($par) $flush(); $list[] = $m[1]; }
        else { if ($list) $flush(); $par[] = $l; }
    }
    $flush();
    return $out;
}
function page_pics(array $ids): array {
    if (!$ids) return [];
    $got = array_column(rows('SELECT id, width, height FROM site_images WHERE id IN (' . marks($ids) . ')', $ids), null, 'id');
    return array_values(array_filter(array_map(fn($i) => isset($got[$i]) ? pic($got[$i]) : null, $ids)));
}
function block_buttons(array $b): string {
    $out = '';
    foreach (['' => 'btn', '2' => 'btn ghost'] as $n => $c) if (($b["bouton$n"] ?? '') !== '' && $u = safe_link(fill($b["lien$n"] ?? ''))) $out .= '<a href="' . h($u) . "\" class=\"$c\">" . h(fill($b["bouton$n"])) . '</a>';
    return $out ? "<p class=\"actions\">$out</p>" : '';
}

/** Affiche les blocs. $wide : page d'accueil, en grandes bandes ; sinon une colonne de lecture. */
function blocks_view(array $blocks, bool $wide = false): void {
    // Un titre, un bandeau ou un bloc automatique ouvre une nouvelle partie.
    $parts = [];
    foreach ($blocks as $b) {
        if (!isset(BLOCKS[$b['type'] ?? ''])) continue;
        if (!$parts || in_array($b['type'], ['titre', 'entete', 'bandeau', 'themes', 'artistes', 'oeuvres', 'agenda'], true) || in_array(end($parts)[0]['type'], ['entete', 'bandeau', 'themes', 'artistes', 'oeuvres', 'agenda'], true)) $parts[] = [];
        $parts[array_key_last($parts)][] = $b;
    }
    foreach ($parts as $part) {
        $b = $part[0];
        if ($b['type'] === 'entete') { if ($wide) block_hero($b); continue; }
        if ($b['type'] === 'bandeau') { echo '<section class="final', $wide ? '' : ' boxed', '"><div class="wrap"><h2>', h(fill($b['titre'] ?? '')), '</h2>', str_replace(['<p class="actions">', '</p>'], '', block_buttons($b)), '</div></section>'; continue; }
        $only = array_unique(array_column(array_slice($part, 1), 'type')) === ['question'];
        ob_start();
        $n = count($part);
        for ($i = 0; $i < $n; $i++) {
            $t = $part[$i]['type'];
            if ($t === 'point' || $t === 'question') { // Les blocs voisins de même sorte forment un seul ensemble.
                echo $t === 'point' ? '<dl class="can">' : '<div class="ask">';
                for (; $i < $n && $part[$i]['type'] === $t; $i++) {
                    $x = $part[$i];
                    echo $t === 'point' ? '<div><dt>' . h(fill($x['titre'] ?? '')) . '</dt><dd>' . rich($x['texte'] ?? '') . '</dd></div>' : '<details><summary>' . h(fill($x['titre'] ?? '')) . '</summary>' . rich($x['texte'] ?? '') . '</details>';
                }
                $i--;
                echo $t === 'point' ? '</dl>' : '</div>';
            } else block_one($part[$i], $wide);
        }
        $html = trim((string) ob_get_clean());
        if ($html !== '') echo '<section class="', $wide ? 'wrap band' . ($only ? ' split' : '') : 'part', '">', $html, '</section>';
    }
}
function block_hero(array $b): void {
    $pics = page_pics($b['images'] ?? []); $demo = demo_works();
    echo '<section class="hero"><div class="wrap"><div class="hero-text"><h1>', h(fill($b['titre'] ?? '')), '</h1>', rich($b['texte'] ?? ''), block_buttons($b), rich($b['note'] ?? '', 'free'), '</div><div class="hang">';
    if ($pics) foreach ($pics as $p) echo '<figure>', img($p, '', false), '</figure>';
    else foreach (array_slice($demo, 0, 3) as $w) echo '<figure>', img($w['images'][0], '', false), '<figcaption><strong>', h($w['title']), '</strong><br>', h($w['technique']), '<br>', h(size_of($w)), '</figcaption></figure>';
    echo '</div></div></section>';
}
function block_one(array $b, bool $wide): void {
    $h2 = ($b['titre'] ?? '') !== '' ? '<h2>' . h(fill($b['titre'])) . '</h2>' : '';
    switch ($b['type']) {
        case 'titre': echo $h2; break;
        case 'intro': echo rich($b['texte'] ?? '', 'lead'); break;
        case 'texte': echo '<div class="prose">', rich($b['texte'] ?? ''), '</div>'; break;
        case 'bouton': echo block_buttons($b); break;
        case 'image': foreach (page_pics($b['images'] ?? []) as $p) echo '<figure class="photo">', str_replace('/m"', '/l"', img($p, $b['alt'] ?? '')), ($b['legende'] ?? '') !== '' ? '<figcaption>' . h(fill($b['legende'])) . '</figcaption>' : '', '</figure>'; break;
        case 'galerie': echo '<div class="album">'; foreach (page_pics($b['images'] ?? []) as $p) echo '<a href="', h($p['large']), '">', img($p, 'Voir en grand'), '</a>'; echo '</div>'; break;
        case 'duo': echo '<div class="duo ', ($b['cote'] ?? '') === 'droite' ? 'droite' : '', '"><div>'; foreach (page_pics($b['images'] ?? []) as $p) echo str_replace('/m"', '/l"', img($p, $b['alt'] ?? '')); echo '</div><div>', $h2, rich($b['texte'] ?? ''), '</div></div>'; break;
        case 'video': echo $h2; video($b['video'] ?? '', $b['titre'] ?: 'Vidéo', 'fr'); break;
        case 'artistes': [$l] = explore_artists([], 3); if ($l) { echo '<div class="head">', $h2, '<a href="/artistes">Tous les artistes</a></div><div class="artists">'; foreach ($l as $a) artist_card($a); echo '</div>'; } break;
        case 'oeuvres': [$l] = explore_works(['q' => '', 'discipline' => '', 'dispo' => false, 'page' => 1]); if ($l) { echo '<div class="head">', $h2, '<a href="/oeuvres">Toutes les œuvres</a></div>'; wall(array_slice($l, 0, 8)); } break;
        case 'agenda': if ($l = agenda(4)) { echo '<div class="head">', $h2, '<a href="/agenda">Tout l\'agenda</a></div>'; event_list($l); } break;
        case 'themes':
            static $once = false; // Un seul essai par page : ses réglages portent des noms uniques.
            if ($once) break;
            $once = true;
            $demo = demo_works(); $look = theme_look('Grand bleu');
            echo $h2, rich($b['texte'] ?? '', 'lead'), '<div class="try" data-look>';
            look_picker($look, $demo, 'demo-');
            $site = $look + ['name' => 'Camille Aubrac', 'tagline' => "Peintures et papiers découpés, entre l'atelier et le bord de mer.", 'discipline' => 'Peinture', 'city' => 'Sète'];
            echo '<div class="preview" inert>'; site_frame($site, '', fn() => site_home($site, $demo, '')); echo '</div></div>';
    }
}
/** Page composée de blocs seulement : accueil, textes légaux, pages libres. */
function content_page(array $p, array $o = []): never {
    $home = $p['slug'] === 'accueil';
    page(fill($p['title']), function () use ($p, $home) {
        if ($home) { if (($p['blocks'][0]['type'] ?? '') !== 'entete') echo '<h1 class="sr-only">', h(fill($p['title'])), '</h1>'; blocks_view($p['blocks'], true); return; }
        echo '<div class="wrap page reading"><h1>', h(fill($p['title'])), '</h1>'; blocks_view($p['blocks']); echo '</div>';
    }, $o + ['raw_title' => $home, 'description' => fill($p['description'])]);
}
/** Page du site : titre et blocs modifiables, puis la partie automatique. */
function wide(string $slug, callable $body): never {
    $p = content($slug);
    page(fill($p['title']), function () use ($p, $body) { echo '<div class="wrap page"><h1>', h(fill($p['title'])), '</h1>'; blocks_view($p['blocks']); $body(); echo '</div>'; }, ['description' => fill($p['description'])]);
}
function slim(string $slug, callable $body, array $o = []): never {
    $p = content($slug);
    narrow(fill($p['title']), function () use ($p, $body) { blocks_view($p['blocks']); $body(); }, $o + ['description' => fill($p['description'])]);
}
function wall(array $list): void {
    echo '<div class="wall">';
    foreach ($list as $w) echo '<a href="', h(site_url($w) . work_path($w)), '">', $w['images'] ? img($w['images'][0], $w['title']) : '', '<strong>', h($w['title']), '</strong><span>', h($w['artist']), '</span>', work_deal($w) ? '<span>' . h(work_deal($w)) . '</span>' : '', '</a>';
    echo '</div>';
}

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
