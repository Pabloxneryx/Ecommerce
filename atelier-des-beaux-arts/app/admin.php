<?php
// Espace d'administration : adhésions, programme, messages.

header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex');

if (mb_strlen((string) config('admin_mot_de_passe')) < 12) {
    page('admin/connexion', ['titre' => 'Administration', 'indexer' => false, 'erreur' => 'Choisissez un mot de passe de 12 caractères au moins dans app/config.php pour ouvrir cette page.', 'ferme' => true]);
}

if ($envoi && !hash_equals(jeton(), (string) ($_POST['jeton'] ?? ''))) {
    page('admin/connexion', ['titre' => 'Administration', 'indexer' => false, 'erreur' => 'Votre session a expiré. Reconnectez-vous.'], 403);
}

if (!est_admin()) {
    $erreur = '';
    if ($envoi && ($_POST['action'] ?? '') === 'connexion') {
        if (trop_de_tentatives('connexion', 6, 900)) {
            $erreur = 'Trop d\'essais. Réessayez dans 15 minutes.';
        } elseif (hash_equals(empreinte_admin(), hash('sha256', 'admin|' . (is_string($_POST['mot_de_passe'] ?? null) ? $_POST['mot_de_passe'] : '')))) {
            session_regenerate_id(true);
            $_SESSION['admin'] = empreinte_admin();
            rediriger('/admin');
        } else {
            noter_tentative('connexion');
            $erreur = 'Mot de passe incorrect.';
        }
    }
    page('admin/connexion', ['titre' => 'Administration', 'indexer' => false, 'erreur' => $erreur]);
}

$id = (int) ($_POST['id'] ?? 0);
if ($envoi) {
    $retour = '/admin';
    switch ($_POST['action'] ?? '') {
        case 'deconnexion':
            $_SESSION = [];
            session_destroy();
            rediriger('/admin');
        case 'statut':
            if (isset(STATUTS[ligne('statut')])) {
                requete('UPDATE ada_adhesions SET statut = ? WHERE id = ?', [ligne('statut'), $id]);
                // Seule une adhésion active peut avoir une fiche publique
                if (ligne('statut') !== 'active') requete('UPDATE ada_adhesions SET publie = 0 WHERE id = ?', [$id]);
            }
            break;
        case 'publier':
            $a = requete("SELECT * FROM ada_adhesions WHERE id = ? AND annuaire = 1 AND moins_16 = 0 AND statut = 'active'", [$id])->fetch();
            if ($a) {
                $s = $a['slug'];
                if (!$s) {
                    $s = slug($a['nom_artiste']);
                    if (requete('SELECT 1 FROM ada_adhesions WHERE slug = ?', [$s])->fetch()) $s .= '-' . $id;
                }
                requete('UPDATE ada_adhesions SET publie = 1 - publie, slug = ? WHERE id = ?', [$s, $id]);
            }
            break;
        case 'supprimer_adhesion':
            $a = requete('SELECT image FROM ada_adhesions WHERE id = ?', [$id])->fetch();
            if ($a) {
                requete('DELETE FROM ada_paiements WHERE adhesion_id = ?', [$id]);
                requete('DELETE FROM ada_adhesions WHERE id = ?', [$id]);
                supprimer_image($a['image']);
            }
            break;
        case 'verifier_helloasso':
            try {
                helloasso_jeton(true);
                $n = verifier_paiements_ouverts(15, true);
                $_SESSION['avis'] = 'La connexion à HelloAsso fonctionne. ' . ($n ? "Paiements en attente vérifiés : $n." : 'Aucun paiement en attente.');
            } catch (ErreurHelloAsso $x) {
                $_SESSION['avis'] = $x->getMessage();
            }
            break;
        case 'evenement':
            $retour = '/admin/programme';
            $debut = DateTimeImmutable::createFromFormat('!Y-m-d', ligne('debut'));
            $fin = DateTimeImmutable::createFromFormat('!Y-m-d', ligne('fin')) ?: null;
            if (!isset(TYPES_EVENEMENT[ligne('type')]) || ligne('titre') === '' || !$debut || ($fin && $fin < $debut)) {
                $_SESSION['avis'] = "Événement non enregistré : il faut un type, un titre et une date de début, et une fin qui ne précède pas le début.";
                break;
            }
            $v = [ligne('type'), ligne('titre', 160), $debut->format('Y-m-d'), $fin?->format('Y-m-d'), ligne('horaire', 80), ligne('lieu', 200), champ('description', 5000), adresse_web(ligne('lien', 255)), (int) isset($_POST['publie'])];
            if ($id) requete('UPDATE ada_evenements SET type=?, titre=?, debut=?, fin=?, horaire=?, lieu=?, description=?, lien=?, publie=? WHERE id=?', [...$v, $id]);
            else requete('INSERT INTO ada_evenements (type, titre, debut, fin, horaire, lieu, description, lien, publie) VALUES (?,?,?,?,?,?,?,?,?)', $v);
            $_SESSION['avis'] = 'Événement enregistré.';
            break;
        case 'supprimer_evenement':
            $retour = '/admin/programme';
            requete('DELETE FROM ada_evenements WHERE id = ?', [$id]);
            break;
        case 'message_traite':
            $retour = '/admin/messages';
            requete('UPDATE ada_messages SET traite = 1 - traite WHERE id = ?', [$id]);
            break;
        case 'supprimer_message':
            $retour = '/admin/messages';
            requete('DELETE FROM ada_messages WHERE id = ?', [$id]);
            break;
    }
    rediriger($retour);
}

// Rattrape les paiements dont la notification se serait perdue
if ($chemin === '/admin' && helloasso_actif()) {
    try {
        verifier_paiements_ouverts(3);
    } catch (ErreurHelloAsso $x) {
        $_SESSION['avis'] ??= $x->getMessage();
    }
}

$avis = $_SESSION['avis'] ?? '';
unset($_SESSION['avis']);
$commun = ['titre' => 'Administration', 'indexer' => false, 'avis' => $avis, 'admin' => true];

if (preg_match('~^/admin/image/(\d+)$~', $chemin, $m)) {
    servir_image((string) requete('SELECT image FROM ada_adhesions WHERE id = ?', [$m[1]])->fetchColumn(), false);
}

switch ($chemin) {
    case '/admin':
        page('admin/adhesions', $commun + [
            'onglet' => 'adhesions',
            'adhesions' => requete('SELECT * FROM ada_adhesions ORDER BY FIELD(statut, "a_traiter", "active", "refusee"), id DESC')->fetchAll(),
            'paiements' => requete('SELECT * FROM ada_paiements ORDER BY id')->fetchAll(),
            'total' => requete("SELECT COUNT(*) n, COALESCE(SUM(montant), 0) s FROM ada_adhesions WHERE statut = 'active' AND saison = ?", [SAISON])->fetch(),
        ]);
    case '/admin/programme':
        $modif = isset($_GET['id']) ? requete('SELECT * FROM ada_evenements WHERE id = ?', [(int) $_GET['id']])->fetch() : null;
        page('admin/programme', $commun + ['onglet' => 'programme', 'modif' => $modif ?: null, 'evenements' => requete('SELECT * FROM ada_evenements ORDER BY debut DESC')->fetchAll()]);
    case '/admin/messages':
        page('admin/messages', $commun + ['onglet' => 'messages', 'messages' => requete('SELECT * FROM ada_messages ORDER BY traite, id DESC')->fetchAll()]);
    case '/admin/export':
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="adhesions-' . date('Y-m-d') . '.csv"');
        $cols = ['id', 'creee_le', 'saison', 'formule', 'montant', 'reglement', 'statut', 'profil', 'structure', 'prenom', 'nom', 'email', 'telephone', 'code_postal', 'ville', 'moins_16', 'representant', 'nom_artiste', 'disciplines', 'site', 'instagram'];
        $f = fopen('php://output', 'w');
        fwrite($f, "\xEF\xBB\xBF");
        fputcsv($f, $cols, ';', '"', '');
        foreach (requete('SELECT ' . implode(',', $cols) . ' FROM ada_adhesions ORDER BY nom, prenom') as $l) {
            // Neutralise les cellules qu'un tableur lirait comme des formules
            fputcsv($f, array_map(fn($c) => preg_match('/^[=+\-@\t]/', (string) $c) ? "'" . $c : $c, $l), ';', '"', '');
        }
        exit;
}
erreur_404();
