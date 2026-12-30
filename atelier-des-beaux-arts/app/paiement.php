<?php
// Page de suivi du paiement : /paiement/{clé}, puis /retour ou /erreur après HelloAsso.

$a = requete('SELECT * FROM ada_adhesions WHERE cle = ?', [$m[1]])->fetch();
if (!$a) erreur_404();
header('Cache-Control: private, no-store');
$etape = $m[2] ?? '';
$souci = $etape === '/erreur' ? "Le paiement n'a pas abouti. Vous n'avez pas besoin de remplir à nouveau le formulaire." : '';

$ouverts = requete("SELECT * FROM ada_paiements WHERE adhesion_id = ? AND etat IN ('en_cours', 'abandonne') ORDER BY id DESC LIMIT 4", [$a['id']])->fetchAll();
$verifie = true;
if ($a['statut'] === 'a_traiter' && $ouverts && helloasso_actif() && ($envoi || $etape !== '')) {
    try {
        foreach ($ouverts as $p) if (verifier_paiement($p) === 'paye') break;
    } catch (ErreurHelloAsso $x) {
        error_log($x->getMessage());
        $verifie = false;
    }
    $a = requete('SELECT * FROM ada_adhesions WHERE id = ?', [$a['id']])->fetch();
}
$paye = $a['statut'] === 'active';

if ($envoi && !$paye && $a['statut'] === 'a_traiter' && helloasso_actif()) {
    if (!$verifie) {
        // Sans réponse sur le paiement précédent, en ouvrir un autre risquerait de faire payer deux fois
        $souci = "HelloAsso ne répond pas pour le moment. Réessayez dans quelques minutes : votre demande est bien enregistrée.";
    } elseif (trop_de_tentatives('paiement', 10, 3600)) {
        $souci = 'Trop de tentatives. Réessayez dans une heure ou écrivez-nous.';
    } else {
        noter_tentative('paiement');
        try {
            rediriger(creer_paiement($a));
        } catch (ErreurHelloAsso $x) {
            error_log($x->getMessage());
            $souci = "Le paiement n'a pas pu s'ouvrir. Réessayez dans quelques minutes : votre demande est bien enregistrée.";
        }
    }
}

$essai = max(0, (int) ($_GET['essai'] ?? 0));
$attente = !$paye && $etape === '/retour' && !$souci;
if ($attente && $essai < 6) header('Refresh: 5; url=/paiement/' . $a['cle'] . '/retour?essai=' . ($essai + 1));

page('paiement', ['titre' => $paye ? 'Adhésion confirmée' : 'Votre paiement', 'indexer' => false, 'actif' => 'adherer', 'a' => $a, 'paye' => $paye,
    'attente' => $attente, 'patience' => $essai < 6, 'souci' => $souci, 'possible' => $a['statut'] === 'a_traiter' && helloasso_actif()]);
