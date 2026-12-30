<?php
// Formulaire d'adhésion : affichage, contrôle et enregistrement.

$erreurs = [];
if ($envoi) {
    $formule = ligne('formule');
    $profil = ligne('profil');
    $artiste = $profil === 'artiste';
    $mineur = isset($_POST['moins_16']);
    $annuaire = $artiste && !$mineur && isset($_POST['annuaire']);
    $moyens = REGLEMENTS;
    if (!helloasso_actif()) unset($moyens['helloasso']);
    $disciplines = array_values(array_intersect(DISCIPLINES, array_filter((array) ($_POST['disciplines'] ?? []), 'is_string')));
    $email = ligne('email', 190);
    $montant = FORMULES[$formule]['montant'] ?? 0;

    if (!isset(FORMULES[$formule])) $erreurs['formule'] = 'Choisissez une cotisation.';
    if ($formule === 'bienfaiteur') {
        $libre = ligne('montant_libre', 8);
        if (!ctype_digit($libre) || (int) $libre < $montant || (int) $libre > 100000) $erreurs['montant_libre'] = "Indiquez un montant entier d'au moins $montant €.";
        else $montant = (int) $libre;
    }
    if (!in_array($profil, ['artiste', 'sympathisant'], true)) $erreurs['profil'] = 'Indiquez si vous êtes artiste ou sympathisant.';
    if (ligne('prenom') === '') $erreurs['prenom'] = 'Indiquez votre prénom.';
    if (ligne('nom') === '') $erreurs['nom'] = 'Indiquez votre nom.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $erreurs['email'] = 'Indiquez une adresse e-mail valide, par exemple nom@exemple.fr.';
    if ($mineur && ligne('representant') === '') $erreurs['representant'] = 'Indiquez le nom du représentant légal.';
    if ($mineur && !isset($_POST['autorisation'])) $erreurs['autorisation'] = "L'autorisation du représentant légal est nécessaire.";
    if (!isset($moyens[ligne('reglement')])) $erreurs['reglement'] = 'Choisissez un moyen de règlement.';
    if (!isset($_POST['statuts'])) $erreurs['statuts'] = "Cochez cette case pour adhérer à l'association.";
    if ($artiste && !$disciplines) $erreurs['disciplines'] = 'Choisissez au moins une discipline.';
    $site = $artiste ? ligne('site', 255) : '';
    if ($site !== '' && ($site = adresse_web($site)) === '') $erreurs['site'] = 'Cette adresse ne semble pas valide. Exemple : www.monsite.fr';
    $insta = $artiste ? preg_replace('~^(https?://)?(www\.)?instagram\.com/~i', '', ligne('instagram', 120)) : '';
    $insta = rtrim(ltrim(explode('?', $insta)[0], '@'), '/');
    if ($insta !== '' && !preg_match('/^[\w.]{1,30}$/', $insta)) $erreurs['instagram'] = 'Indiquez seulement le nom du compte, par exemple @monatelier.';

    // Champ invisible : seuls les robots le remplissent
    if (ligne('fax') !== '') rediriger('/adherer/merci');

    if (!$erreurs) {
        $image = '';
        $cle = bin2hex(random_bytes(16));
        try {
            if (trop_de_tentatives('adhesion', 6, 3600)) {
                $erreurs['general'] = 'Plusieurs demandes viennent déjà de partir de votre connexion. Réessayez dans une heure ou écrivez-nous.';
            } else {
                if ($artiste) $image = recevoir_image($_FILES['image'] ?? [], $erreurs['image']);
                $erreurs = array_filter($erreurs);
                if (!$erreurs) {
                    requete('INSERT INTO ada_adhesions (creee_le, saison, formule, montant, profil, structure, prenom, nom, email, telephone, code_postal, ville, moins_16, representant, reglement, message, nom_artiste, disciplines, bio, site, instagram, image, image_legende, annuaire, cle)
                        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [
                        date('Y-m-d H:i:s'), SAISON, $formule, $montant, $profil, ligne('structure', 160), ligne('prenom', 80), ligne('nom', 80), $email,
                        ligne('telephone', 40), ligne('code_postal', 12), ligne('ville', 100), (int) $mineur, $mineur ? ligne('representant', 160) : '', ligne('reglement'), champ('message', 2000),
                        $artiste ? (ligne('nom_artiste', 120) ?: ligne('prenom', 60) . ' ' . ligne('nom', 59)) : '', implode(', ', $artiste ? $disciplines : []),
                        $artiste ? champ('bio', 1500) : '', $site, $insta, $image, $artiste ? ligne('image_legende', 200) : '', (int) $annuaire, $cle,
                    ]);
                    noter_tentative('adhesion');
                }
            }
        } catch (PDOException $x) {
            error_log((string) $x);
            supprimer_image($image);
            $erreurs['general'] = "Votre demande n'a pas pu être enregistrée. Vos réponses sont conservées ci-dessous : réessayez dans quelques minutes, ou écrivez-nous à " . config('email_association') . '.';
        }
    }

    if (!$erreurs) {
        $nom = ligne('prenom', 80) . ' ' . ligne('nom', 80);
        $suite = [
            'helloasso' => "Si vous n'avez pas terminé le paiement, reprenez-le ici : " . config('url') . "/paiement/$cle",
            'virement' => "Nous vous envoyons nos coordonnées bancaires par e-mail.",
            'cheque' => 'Chèque à l\'ordre de « ' . ASSO_NOM . ' », à envoyer au ' . ASSO_ADRESSE . ', ' . ASSO_VILLE . '.',
            'especes' => "Nous vous proposons un rendez-vous au " . ASSO_ADRESSE . ' pour le règlement.',
        ][ligne('reglement')];
        envoyer_mail($email, "Votre demande d'adhésion " . SAISON, "Bonjour,\n\nNous avons bien reçu votre demande d'adhésion à l'" . ASSO_NOM . ".\n\nCotisation " . SAISON . " : " . FORMULES[$formule]['nom'] . ", $montant €\nRèglement : " . $moyens[ligne('reglement')] . "\n$suite\n\nVotre adhésion prend effet dès réception de la cotisation.\n\nÀ bientôt,\n" . ASSO_NOM . "\n" . ASSO_ADRESSE . ', ' . ASSO_VILLE);
        envoyer_mail((string) config('email_association'), "Nouvelle adhésion : $nom", "$nom ($email)\n" . FORMULES[$formule]['nom'] . ", $montant €, " . $moyens[ligne('reglement')] . "\nProfil : $profil\n\nÀ traiter sur " . config('url') . '/admin', $email);
        if (ligne('reglement') === 'helloasso') {
            try {
                rediriger(creer_paiement(requete('SELECT * FROM ada_adhesions WHERE cle = ?', [$cle])->fetch()));
            } catch (ErreurHelloAsso $x) {
                error_log($x->getMessage());
                rediriger("/paiement/$cle/erreur");
            }
        }
        rediriger('/adherer/merci?reglement=' . ligne('reglement'));
    }
}

page('adherer', [
    'titre' => 'Adhérer', 'actif' => 'adherer', 'erreurs' => $erreurs,
    'description' => "Adhérez à l'Atelier des Beaux-Arts à Montpellier : 30 € par an, 20 € en tarif réduit. Artistes et sympathisants bienvenus.",
], $erreurs ? 422 : 200);
