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

    // Paiement par carte avec HelloAsso (facultatif ; laissez les clés vides pour ne pas le proposer)
    // Clés : HelloAsso > Mon compte > Intégrations et API
    'helloasso_organisation'  => 'atelier-des-beaux-arts-2', // fin de l'adresse helloasso.com/associations/…
    'helloasso_client_id'     => '',
    'helloasso_client_secret' => '',
    'helloasso_test'          => false, // true = environnement d'essai helloasso-sandbox.com (autres clés)

    // true = le site n'apparaît pas dans Google (utile pendant la préparation)
    'masquer_moteurs' => false,
];
