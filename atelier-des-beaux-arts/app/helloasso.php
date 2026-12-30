<?php
// Paiement des cotisations par HelloAsso (API v5, « Checkout »).
// Documentation : https://dev.helloasso.com
//
// Règle suivie partout : ni l'adresse de retour ni la notification ne prouvent un paiement.
// Elles déclenchent seulement une vérification directe auprès de HelloAsso (verifier_paiement).

class ErreurHelloAsso extends RuntimeException {}

const ETATS_PAIEMENT = [
    'en_cours' => 'Paiement commencé', 'paye' => 'Payé', 'abandonne' => 'Paiement non terminé',
    'rembourse' => 'Remboursé', 'conteste' => 'Contesté', 'a_verifier' => 'À vérifier sur HelloAsso',
];

function helloasso_actif(): bool
{
    return config('helloasso_client_id') && config('helloasso_client_secret') && config('helloasso_organisation');
}

function helloasso_serveur(): string
{
    return (string) (config('helloasso_serveur') ?: (config('helloasso_test') ? 'https://api.helloasso-sandbox.com' : 'https://api.helloasso.com'));
}

/** Requête HTTP ; renvoie [code, données]. */
function helloasso_http(string $methode, string $chemin, array $entetes, ?string $corps = null): array
{
    $c = curl_init(helloasso_serveur() . $chemin);
    curl_setopt_array($c, [
        CURLOPT_CUSTOMREQUEST => $methode, CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => [...$entetes, 'Accept: application/json'],
        CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12, CURLOPT_FOLLOWLOCATION => false,
    ]);
    if ($corps !== null) curl_setopt($c, CURLOPT_POSTFIELDS, $corps);
    $r = curl_exec($c);
    if ($r === false) throw new ErreurHelloAsso('HelloAsso injoignable : ' . curl_error($c));
    return [(int) curl_getinfo($c, CURLINFO_RESPONSE_CODE), json_decode($r, true) ?: []];
}

/** Jeton d'accès, valable 30 minutes et gardé en cache : HelloAsso limite le nombre de demandes. */
function helloasso_jeton(bool $renouveler = false): string
{
    $f = fopen(DONNEES . '/helloasso-jeton.php', 'c+');
    if (!$f) throw new ErreurHelloAsso('Le dossier app/donnees doit être accessible en écriture.');
    @chmod(DONNEES . '/helloasso-jeton.php', 0600);
    flock($f, LOCK_EX);
    try {
        $compte = hash('sha256', helloasso_serveur() . '|' . config('helloasso_client_id') . '|' . config('helloasso_client_secret'));
        $j = json_decode(substr((string) stream_get_contents($f), 15), true);
        if (!$renouveler && $j && $j['compte'] === $compte && $j['expire'] > time() + 60) return $j['jeton'];
        [$code, $d] = helloasso_http('POST', '/oauth2/token', ['Content-Type: application/x-www-form-urlencoded'], http_build_query([
            'grant_type' => 'client_credentials', 'client_id' => config('helloasso_client_id'), 'client_secret' => config('helloasso_client_secret'),
        ]));
        if ($code !== 200 || empty($d['access_token'])) throw new ErreurHelloAsso("Connexion refusée par HelloAsso (code $code). Vérifiez les clés et le mode test.");
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, "<?php exit; ?>\n" . json_encode(['compte' => $compte, 'jeton' => $d['access_token'], 'expire' => time() + (int) ($d['expires_in'] ?? 1500)]));
        return $d['access_token'];
    } finally {
        flock($f, LOCK_UN);
        fclose($f);
    }
}

function helloasso_api(string $methode, string $chemin, ?array $corps = null): array
{
    $json = $corps === null ? null : json_encode($corps, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $chemin = '/v5/organizations/' . rawurlencode((string) config('helloasso_organisation')) . $chemin;
    foreach ([false, true] as $renouveler) {
        $r = helloasso_http($methode, $chemin, ['Authorization: Bearer ' . helloasso_jeton($renouveler), 'Content-Type: application/json'], $json);
        if ($r[0] !== 401) return $r;
    }
    return $r;
}

/** Prépare un paiement et renvoie l'adresse HelloAsso où envoyer l'adhérent (valable 15 minutes). */
function creer_paiement(array $a): string
{
    $reference = bin2hex(random_bytes(16));
    $page = rtrim((string) config('url'), '/') . '/paiement/' . $a['cle'];
    $demande = [
        'totalAmount' => $a['montant'] * 100, 'initialAmount' => $a['montant'] * 100,
        'itemName' => 'Cotisation ' . $a['saison'] . ', ' . (FORMULES[$a['formule']]['nom'] ?? 'membre'),
        'backUrl' => $page, 'errorUrl' => $page . '/erreur', 'returnUrl' => $page . '/retour',
        'containsDonation' => false, 'metadata' => ['reference' => $reference],
    ];
    // Pour un mineur ou une structure, le payeur est une autre personne : il se présente lui-même.
    $payeur = $a['moins_16'] || $a['structure'] !== '' ? [] : ['payer' => ['firstName' => $a['prenom'], 'lastName' => $a['nom'], 'email' => $a['email']]];
    [$code, $d] = helloasso_api('POST', '/checkout-intents', $demande + $payeur);
    // HelloAsso refuse certains noms (une seule lettre, chiffres…) : on réessaie sans préremplir.
    if ($code === 400 && $payeur) [$code, $d] = helloasso_api('POST', '/checkout-intents', $demande);
    if ($code === 409) throw new ErreurHelloAsso("Le compte HelloAsso de l'association ne peut pas encore recevoir de paiements (code 409).");
    if ($code !== 200 || empty($d['id']) || empty($d['redirectUrl'])) throw new ErreurHelloAsso("Paiement refusé par HelloAsso (code $code) : " . substr((string) json_encode($d), 0, 400));
    if (!preg_match('~^https://([a-z0-9-]+\.)*helloasso(-sandbox)?\.com/~i', $d['redirectUrl'])) throw new ErreurHelloAsso('Adresse de paiement inattendue.');
    requete('INSERT INTO ada_paiements (adhesion_id, intention, reference, montant, cree_le) VALUES (?,?,?,?,?)', [$a['id'], $d['id'], $reference, $a['montant'], date('Y-m-d H:i:s')]);
    return $d['redirectUrl'];
}

/** Interroge HelloAsso, met à jour le paiement et active l'adhésion s'il est réglé. Renvoie l'état. */
function verifier_paiement(array $p): string
{
    [$code, $d] = helloasso_api('GET', '/checkout-intents/' . (int) $p['intention']);
    if ($code !== 200) throw new ErreurHelloAsso("Vérification impossible (code $code).");

    $commande = $d['order'] ?? null;
    $regle = 0;
    $autres = [];
    foreach ($commande['payments'] ?? [] as $x) {
        $s = $x['state'] ?? '';
        if ($s === 'Authorized' || ($s === 'AuthorizedPreprod' && config('helloasso_test'))) $regle += (int) ($x['amount'] ?? 0);
        else $autres[] = $s;
    }
    $ref = $d['metadata']['reference'] ?? null;
    if ($commande && $ref !== null && $ref !== $p['reference']) $etat = 'a_verifier';
    elseif ($regle >= $p['montant'] * 100) $etat = 'paye';
    elseif (array_intersect($autres, ['Refunded', 'Refunding'])) $etat = 'rembourse';
    elseif (in_array('Contested', $autres, true)) $etat = 'conteste';
    elseif ($regle > 0) $etat = 'a_verifier';
    else $etat = strtotime($p['cree_le']) < time() - 45 * 60 ? 'abandonne' : 'en_cours'; // délai conseillé par HelloAsso

    // Un paiement déjà réglé ne redevient jamais « en cours »
    if (in_array($p['etat'], ['paye', 'rembourse', 'conteste'], true) && in_array($etat, ['en_cours', 'abandonne'], true)) $etat = $p['etat'];

    $bdd = bdd();
    $bdd->beginTransaction();
    try {
        // Retour du visiteur et notification peuvent arriver ensemble : le premier seul fait changer l'état
        $change = requete('UPDATE ada_paiements SET etat = ?, commande = ? WHERE id = ? AND etat <> ?', [$etat, $commande['id'] ?? null, $p['id'], $etat])->rowCount() === 1;
        requete('UPDATE ada_paiements SET verifie_le = ? WHERE id = ?', [date('Y-m-d H:i:s'), $p['id']]);
        $active = $change && $etat === 'paye' && requete("UPDATE ada_adhesions SET statut = 'active', reglement = 'helloasso' WHERE id = ? AND statut = 'a_traiter'", [$p['adhesion_id']])->rowCount() === 1;
        $bdd->commit();
    } catch (Throwable $x) {
        $bdd->rollBack();
        throw $x;
    }
    if ($change && !in_array($etat, ['en_cours', 'abandonne'], true)) prevenir_paiement($p, $etat, $active);
    return $etat;
}

function prevenir_paiement(array $p, string $etat, bool $active): void
{
    $a = requete('SELECT * FROM ada_adhesions WHERE id = ?', [$p['adhesion_id']])->fetch();
    if (!$a) return;
    $nom = $a['prenom'] . ' ' . $a['nom'];
    $admin = "\n\nDossier : " . config('url') . '/admin';
    if ($active) {
        envoyer_mail($a['email'], 'Votre adhésion ' . $a['saison'] . ' est confirmée', "Bonjour,\n\nNous avons bien reçu votre cotisation de {$p['montant']} €. Votre adhésion à l'" . ASSO_NOM . " est active pour l'année {$a['saison']}.\n"
            . ($a['annuaire'] ? "\nVotre page d'artiste sera mise en ligne après relecture.\n" : '') . "\nMerci et à bientôt,\n" . ASSO_NOM);
        envoyer_mail((string) config('email_association'), "Cotisation payée : $nom", "$nom a réglé {$p['montant']} € par HelloAsso. L'adhésion est active." . ($a['annuaire'] ? "\nSa page d'artiste attend votre relecture." : '') . $admin, $a['email']);
        return;
    }
    $texte = [
        'paye' => "Un paiement de {$p['montant']} € est arrivé, mais l'adhésion n'était plus en attente : il s'agit peut-être d'un double paiement ou d'une demande refusée. À rembourser depuis HelloAsso si besoin.",
        'rembourse' => "Le paiement a été remboursé. L'adhésion n'a pas été modifiée : à vous de décider.",
        'conteste' => "Le paiement est contesté par le payeur auprès de sa banque. L'adhésion n'a pas été modifiée.",
        'a_verifier' => "Le montant ou la référence du paiement ne correspond pas à la demande. L'adhésion n'a pas été activée : vérifiez la commande sur HelloAsso.",
    ][$etat];
    envoyer_mail((string) config('email_association'), 'Paiement à examiner : ' . $nom, $texte . $admin);
}

/** Vérifie les paiements restés ouverts, par exemple si une notification s'est perdue. */
function verifier_paiements_ouverts(int $max, bool $tout = false): int
{
    $n = 0;
    $liste = requete("SELECT * FROM ada_paiements WHERE etat = 'en_cours' AND (? OR verifie_le IS NULL OR verifie_le < ?) ORDER BY verifie_le IS NOT NULL, verifie_le, id LIMIT " . $max,
        [(int) $tout, date('Y-m-d H:i:s', time() - 300)])->fetchAll();
    foreach ($liste as $p) {
        verifier_paiement($p);
        $n++;
    }
    return $n;
}

/** Notification envoyée par HelloAsso. On n'en lit que la référence, impossible à deviner. */
function recevoir_notification(): never
{
    header('Content-Type: text/plain; charset=UTF-8');
    $d = json_decode((string) file_get_contents('php://input', false, null, 0, 300_000), true);
    $ref = $d['metadata']['reference'] ?? null;
    $type = $d['eventType'] ?? '';
    if (!helloasso_actif() || !is_string($ref) || !preg_match('/^[a-f0-9]{32}$/', $ref) || !in_array($type, ['Order', 'Payment'], true)) {
        exit('ignoré');
    }
    try {
        $p = requete('SELECT * FROM ada_paiements WHERE reference = ?', [$ref])->fetch();
        if ($p) verifier_paiement($p);
        exit('ok');
    } catch (Throwable $x) {
        // Un code d'erreur demande à HelloAsso de renvoyer la notification plus tard
        error_log('Notification HelloAsso : ' . $x->getMessage());
        http_response_code(503);
        exit('à renvoyer');
    }
}
