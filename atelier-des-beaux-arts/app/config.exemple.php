<?php
// Copiez ce fichier sous le nom « config.php » (dans ce même dossier) puis complétez-le.
// Il contient des mots de passe : ne l'envoyez à personne et ne le placez jamais dans « www ».
return [
    // Base de données MySQL : espace client OVH > Hébergement > Bases de données
    'bdd_hote'         => 'xxxxx.mysql.db',
    'bdd_nom'          => 'xxxxx',
    'bdd_utilisateur'  => 'xxxxx',
    'bdd_mot_de_passe' => 'xxxxx',

    // Mot de passe de la page /admin : 12 caractères minimum
    'admin_mot_de_passe' => '',

    // Adresse publique du site, sans barre oblique à la fin
    'url' => 'https://www.atelierdesbeauxarts.fr',

    // Redirige http vers https. Activez d'abord le certificat SSL dans l'espace client OVH.
    'forcer_https' => true,

    // Reçoit une alerte à chaque adhésion et à chaque message
    'email_association' => 'atelierdesbeauxartsmontpellier@gmail.com',
    // Expéditeur des e-mails : une adresse qui existe sur votre nom de domaine
    'email_expediteur'  => 'contact@atelierdesbeauxarts.fr',

    // Facultatif : lien du formulaire d'adhésion HelloAsso, pour le paiement par carte
    'helloasso_adhesion' => '',

    // true = le site n'apparaît pas dans Google (utile pendant la préparation)
    'masquer_moteurs' => false,
];
