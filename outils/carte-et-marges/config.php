<?php
/*
 * Configuration de « Carte et marges ».
 * Modifiez ce fichier AVANT de l'envoyer sur le serveur.
 */
return [
    // Clé d'installation : demandée une seule fois, à la création du premier compte.
    // Remplacez-la par une phrase longue que vous seul connaissez (12 caractères minimum, 20 conseillés).
    'setup_key' => 'CHANGEZ-MOI',

    // Dossier où sont rangées les données (recettes, comptes, photos, sauvegardes).
    // Par défaut : le sous-dossier « data », protégé par un fichier .htaccess.
    // Plus sûr : un dossier situé EN DEHORS de « www » (jamais accessible par le web) :
    //   'data_dir' => dirname($_SERVER['DOCUMENT_ROOT']) . '/carte-donnees',
    'data_dir' => __DIR__ . '/data',

    // Déconnexion automatique après ce nombre d'heures sans activité.
    'session_hours' => 12,

    // Redirige automatiquement vers https:// (laissez true une fois le certificat SSL actif).
    'force_https' => true,

    // Nombre de sauvegardes quotidiennes automatiques conservées.
    'backups_kept' => 30,
];
