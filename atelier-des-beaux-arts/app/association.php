<?php
// Informations de l'association affichées sur le site. À mettre à jour chaque année.

const ASSO_NOM      = 'Atelier des Beaux-Arts';
const ASSO_ADRESSE  = "5 rue d'Aubeterre";
const ASSO_VILLE    = '34000 Montpellier';
const ASSO_FACEBOOK = 'https://www.facebook.com/atelierdesbeauxarts/';

// Mentions légales : à compléter avant la mise en ligne
const ASSO_RNA       = '';  // numéro W…
const ASSO_DIRECTION = '';  // responsable de la publication

// Cotisations votées par l'assemblée générale pour cet exercice
const SAISON = 2027;
const FORMULES = [
    'actif'       => ['nom' => 'Membre',             'montant' => 30,  'detail' => "Artiste ou sympathisant : vous participez aux activités et votez à l'assemblée générale."],
    'reduit'      => ['nom' => 'Membre, tarif réduit', 'montant' => 20,  'detail' => "Étudiants, demandeurs d'emploi, bénéficiaires de minima sociaux. Mêmes droits, même voix."],
    'bienfaiteur' => ['nom' => 'Membre bienfaiteur', 'montant' => 200, 'detail' => "À partir de 200 €, pour soutenir plus fortement le projet. Une voix, comme tous les membres."],
];

const DISCIPLINES = ['Peinture', 'Dessin', 'Sculpture', 'Gravure et sérigraphie', 'Photographie', 'Art urbain', 'Illustration', 'Céramique', 'Textile', "Métiers d'art", 'Vidéo et numérique', 'Installation', 'Écriture et édition', 'Musique', 'Théâtre et performance', 'Danse', 'Autre'];

const TYPES_EVENEMENT = [
    'exposition' => 'Exposition', 'atelier' => 'Atelier', 'spectacle' => 'Spectacle',
    'rencontre' => 'Rencontre', 'appel' => 'Appel à candidatures', 'association' => "Vie de l'association",
];

const REGLEMENTS = ['helloasso' => 'Carte bancaire (HelloAsso)', 'virement' => 'Virement', 'cheque' => 'Chèque', 'especes' => 'Espèces, sur place'];
const STATUTS    = ['a_traiter' => 'À traiter', 'active' => 'Active', 'refusee' => 'Refusée'];

const ACTIONS = [
    ['titre' => 'Montrer', 'couleur' => 'rose', 'graine' => 24, 'resume' => 'Expositions, événements et spectacles ouverts à tous.',
     'texte' => "Nous organisons des expositions, des événements et des spectacles, et nous participons à ceux des autres : foires, salons, festivals. Les artistes émergents y ont toute leur place.",
     'points' => ['Expositions et spectacles', 'Participation à des salons et festivals', "Vente d'œuvres pendant les événements"]],
    ['titre' => 'Transmettre', 'couleur' => 'jaune', 'graine' => 57, 'resume' => 'Ateliers, stages et médiation, y compris hors les murs.',
     'texte' => "Nous menons des ateliers d'initiation, des stages et des actions de médiation, gratuits ou payants. Ils peuvent aussi se tenir là où sont les publics : écoles, structures sociales et médico-sociales, établissements de santé, lieux de privation de liberté.",
     'points' => ["Ateliers d'initiation et stages", 'Éducation artistique et culturelle', "Transmission des savoir-faire et des métiers d'art"]],
    ['titre' => 'Accompagner', 'couleur' => 'bleu', 'graine' => 83, 'resume' => 'Statut, droits, dossiers : un appui concret aux artistes.',
     'texte' => "Statut, droits sociaux, démarches administratives, candidatures : nous aidons les artistes à structurer leur activité, avec une attention particulière à ceux qui débutent.",
     'points' => ['Information sur le statut et les droits', 'Aide aux dossiers et aux candidatures', 'Formations, résidences, échanges de savoir-faire']],
    ['titre' => 'Relier', 'couleur' => 'rose', 'graine' => 112, 'resume' => 'Artistes, lieux, professionnels, financeurs : faire se rencontrer.',
     'texte' => "Nous mettons les artistes en relation avec les lieux de diffusion, les professionnels et les financeurs. Nous coopérons avec les collectivités, les établissements et les associations qui partagent nos buts.",
     'points' => ['Mise en relation avec les lieux', 'Rencontres professionnelles', 'Réponses communes à des appels à projets']],
];
