<?php
const SUJETS = ['Une question sur l\'association', 'Un projet ou un partenariat', 'Une intervention ou un atelier', 'Une candidature d\'artiste', 'Mes données personnelles', 'Autre'];

$erreurs = [];
$envoye = isset($_GET['envoye']);
if ($envoi) {
    if (ligne('fax') !== '') rediriger('/contact?envoye=1');
    $email = ligne('email', 190);
    if (ligne('nom') === '') $erreurs['nom'] = 'Indiquez votre nom.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $erreurs['email'] = 'Indiquez une adresse e-mail valide, par exemple nom@exemple.fr.';
    if (!in_array(ligne('sujet'), SUJETS, true)) $erreurs['sujet'] = 'Choisissez un sujet.';
    if (mb_strlen(champ('message', 5000)) < 10) $erreurs['message'] = 'Écrivez votre message (10 caractères au moins).';
    if (!$erreurs) {
        try {
            if (trop_de_tentatives('contact', 6, 3600)) {
                $erreurs['general'] = 'Plusieurs messages viennent déjà de partir de votre connexion. Réessayez dans une heure.';
            } else {
                requete('INSERT INTO ada_messages (recu_le, nom, email, sujet, message) VALUES (?,?,?,?,?)', [date('Y-m-d H:i:s'), ligne('nom', 120), $email, ligne('sujet', 60), champ('message', 5000)]);
                noter_tentative('contact');
                envoyer_mail((string) config('email_association'), 'Site : ' . ligne('sujet', 60), ligne('nom', 120) . " ($email)\n\n" . champ('message', 5000), $email);
                rediriger('/contact?envoye=1');
            }
        } catch (PDOException $x) {
            error_log((string) $x);
            $erreurs['general'] = "Votre message n'a pas pu être envoyé. Écrivez-nous directement à " . config('email_association') . '.';
        }
    }
}
page('contact', ['titre' => 'Contact', 'actif' => 'contact', 'erreurs' => $erreurs, 'envoye' => $envoye, 'description' => "Écrire à l'Atelier des Beaux-Arts, 5 rue d'Aubeterre à Montpellier."], $erreurs ? 422 : 200);
