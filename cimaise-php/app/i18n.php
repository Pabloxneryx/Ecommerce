<?php
declare(strict_types=1);

// Textes des sites d'artistes, en français et en anglais.
const UI = ['fr' => [
    'works' => 'Œuvres',
    'about' => 'À propos',
    'contact' => 'Contact',
    'news' => 'Actualités',
    'siteNav' => 'Site de l\'artiste',
    'seriesNav' => 'Séries',
    'all' => 'Toutes',
    'empty' => 'L\'accrochage est en préparation.',
    'scroll' => 'Œuvres, défilement horizontal',
    'rights' => 'Œuvres protégées, reproduction interdite sans accord.',
    'hosted' => 'Hébergé par',
    'report' => 'Signaler',
    'other' => 'English',
    'series' => 'Série',
    'ask' => 'Demander des informations',
    'near' => 'Œuvres voisines',
    'big' => 'Voir en grand',
    'view' => 'vue',
    'portrait' => 'Portrait de',
    'statement' => 'Démarche',
    'shows' => 'Expositions',
    'solo' => 'personnelle',
    'group' => 'collective',
    'visit' => 'Vidéo',
    'write' => 'Écrire à',
    'regarding' => 'À propos de',
    'name' => 'Votre nom',
    'email' => 'Votre e-mail',
    'message' => 'Message',
    'send' => 'Envoyer',
    'wait' => 'Un instant…',
    'hello' => "Bonjour,\n\nJe m'intéresse à « %s ». ",
    'privacy' => 'Vos coordonnées sont transmises à l\'artiste pour vous répondre, et à personne d\'autre.',
    'privacyLink' => 'Confidentialité',
    'coming' => 'À venir',
    'more' => 'En savoir plus',
    'noNews' => 'Rien à annoncer pour l\'instant.',
    'allNews' => 'Toutes les actualités',
    'follow' => 'Suivre cet artiste',
    'followHint' => 'Recevez ses actualités par e-mail. Un lien de désinscription figure dans chaque message.',
    'subscribe' => 'M\'abonner',
    'play' => 'Lire la vidéo',
    'playHint' => 'La lecture se fait chez',
    'trap' => 'Ne pas remplir',
], 'en' => [
    'works' => 'Works',
    'about' => 'About',
    'contact' => 'Contact',
    'news' => 'News',
    'siteNav' => 'Artist\'s site',
    'seriesNav' => 'Series',
    'all' => 'All',
    'empty' => 'The works are being hung.',
    'scroll' => 'Works, horizontal scroll',
    'rights' => 'All works protected. No reproduction without permission.',
    'hosted' => 'Hosted by',
    'report' => 'Report',
    'other' => 'Français',
    'series' => 'Series',
    'ask' => 'Ask about this work',
    'near' => 'Neighbouring works',
    'big' => 'View larger',
    'view' => 'view',
    'portrait' => 'Portrait of',
    'statement' => 'Statement',
    'shows' => 'Exhibitions',
    'solo' => 'solo',
    'group' => 'group',
    'visit' => 'Video',
    'write' => 'Write to',
    'regarding' => 'About',
    'name' => 'Your name',
    'email' => 'Your email',
    'message' => 'Message',
    'send' => 'Send',
    'wait' => 'One moment…',
    'hello' => "Hello,\n\nI am interested in “%s”. ",
    'privacy' => 'Your details go to the artist so they can reply, and to no one else.',
    'privacyLink' => 'Privacy (in French)',
    'coming' => 'Upcoming',
    'more' => 'Find out more',
    'noNews' => 'Nothing to announce right now.',
    'allNews' => 'All news',
    'follow' => 'Follow this artist',
    'followHint' => 'Get their news by email. Every message has an unsubscribe link.',
    'subscribe' => 'Subscribe',
    'play' => 'Play the video',
    'playHint' => 'Playback is provided by',
    'trap' => 'Leave empty',
]];
const STATUS_EN = [
    'disponible' => 'Available',
    'reservee' => 'Reserved',
    'vendue' => 'Sold',
    'hors-vente' => 'Not for sale',
];
const DISCIPLINE_EN = [
    'Peinture' => 'Painting',
    'Dessin' => 'Drawing',
    'Gravure et estampe' => 'Printmaking',
    'Photographie' => 'Photography',
    'Céramique' => 'Ceramics',
    'Art textile' => 'Textile art',
    'Art numérique' => 'Digital art',
    'Autre' => 'Visual art',
];
const ERRORS_EN = [
    'Vérifiez les champs signalés.' => 'Please check the highlighted fields.',
    'Indiquez votre nom.' => 'Please enter your name.',
    'Indiquez une adresse e-mail valide.' => 'Please enter a valid email address.',
    'Écrivez votre message.' => 'Please write your message.',
    'Message envoyé. L\'artiste vous répondra directement par e-mail.' => 'Message sent. The artist will reply to you by email.',
    'Vous avez envoyé beaucoup de messages. Réessayez dans une heure.' => 'You have sent a lot of messages. Please try again in an hour.',
    'Ce site n\'est pas en ligne : le message n\'a pas été envoyé.' => 'This site is offline: your message was not sent.',
    'Presque fini : ouvrez le lien que nous venons de vous envoyer par e-mail.' => 'Almost done: open the link we have just emailed you.',
    'L\'abonnement est indisponible pour le moment.' => 'Subscriptions are unavailable right now.',
    'Trop de demandes. Réessayez dans une heure.' => 'Too many requests. Please try again in an hour.',
    'La page était ouverte depuis longtemps, ou le formulaire a été envoyé trop vite. Envoyez-le à nouveau.' => 'This page had been open for a long time, or the form was sent too quickly. Please send it again.',
];
const EVENT_KINDS = ['exposition' => 'Exposition', 'vernissage' => 'Vernissage', 'portes-ouvertes' => 'Portes ouvertes', 'atelier' => 'Atelier ou stage', 'rencontre' => 'Rencontre'];
const EVENT_EN = [
    'exposition' => 'Exhibition',
    'vernissage' => 'Opening',
    'portes-ouvertes' => 'Open studio',
    'atelier' => 'Workshop',
    'rencontre' => 'Talk',
];
function ui(string $lang): array { return UI[$lang === 'en' ? 'en' : 'fr']; }
function say(string $s, string $lang): string { return $lang === 'en' ? (ERRORS_EN[$s] ?? $s) : $s; }
function discipline(string $d, string $lang): string { return $lang === 'en' ? (DISCIPLINE_EN[$d] ?? $d) : $d; }
function event_kind(string $k, string $lang = 'fr'): string { return ($lang === 'en' ? EVENT_EN : EVENT_KINDS)[$k] ?? $k; }

// Dates écrites ici : l'extension intl n'est pas indispensable.
const MONTHS = ['fr' => ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    'en' => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']];
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function day(string $d, string $lang = 'fr', bool $month = true, bool $year = true): string {
    $t = strtotime($d);
    $n = (int) date('j', $t);
    return ($n === 1 && $lang === 'fr' && $month ? '1er' : $n) . ($month ? ' ' . MONTHS[$lang][date('n', $t) - 1] : '') . ($year ? ' ' . date('Y', $t) : '');
}
/** Une date ou une période : « 3 – 5 mars 2026 ». */
function days(string $a, string $b, string $lang = 'fr'): string {
    $a = substr($a, 0, 10); $b = substr($b, 0, 10);
    if ($a === $b) return day($a, $lang);
    $y = substr($a, 0, 4) !== substr($b, 0, 4);
    $m = substr($a, 0, 7) !== substr($b, 0, 7);
    return day($a, $lang, $m, $y) . ' – ' . day($b, $lang);
}
function long_day(string $d): string { return DAYS[date('w', strtotime($d))] . ' ' . day($d, 'fr', true, false); }
function stamp(?string $d): string { return $d ? day($d) . ' à ' . date('H:i', strtotime($d)) : 'jamais'; }
