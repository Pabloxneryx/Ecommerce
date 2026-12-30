<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

// Tous les messages passent par la table « mails » : elle sert de file d'attente et de journal.
function can_mail(): bool { return setting('mail_mode') !== 'aucun' && filter_var(setting('mail_from'), FILTER_VALIDATE_EMAIL); }

/** Version mise en page, avec le logo de l'association. Le texte brut part aussi. */
function mail_html(string $text): string {
    $body = nl2br((string) preg_replace('~https?://[^\s<]+~', '<a href="$0" style="color:#2433c9">$0</a>', h($text)), false);
    return '<!doctype html><html lang="fr"><body style="margin:0;background:#ffffff"><div style="max-width:560px;margin:0 auto;padding:24px;font:16px/1.55 Arial,sans-serif;color:#191616"><img src="' . h(url('/logo-email.png'))
        . '" width="200" alt="Atelier des Beaux-Arts" style="display:block;margin:0 0 20px -7px;border:0;color:#191616;font-weight:bold"><div>' . $body . '</div></div></body></html>';
}

const REMINDER_MARKS = ['adherent' => "Nom de l'adhérent", 'date' => 'Fin de la cotisation', 'renouveler' => "« Pour renouveler : » suivi de l'adresse de l'association", 'delai' => 'Délai de grâce, en jours'];
/** Textes modifiables : clé => [nom, moment de l'envoi, objet, texte, repères propres]. Une ligne dont le repère est vide disparaît. */
const TEMPLATES = [
    'invitation' => ['Invitation', "Part quand vous invitez un adhérent à créer son site.", "Votre site d'artiste sur {nom}", "Bonjour {adherent},\n\nVotre cotisation à {association} vous donne droit à un site pour présenter vos œuvres. Créez-le avec ce lien personnel :\n{lien}\n\nÀ bientôt,\n{Association}", ['adherent' => "Nom de l'adhérent", 'lien' => "Lien personnel d'inscription, indispensable"]],
    'bienvenue' => ['Bienvenue', "Part dès qu'un artiste a créé son site.", 'Votre site est créé', "Bonjour {adherent},\n\nVotre site est prêt à recevoir vos œuvres. Il reste un brouillon tant que vous ne le mettez pas en ligne.\n\nPour bien démarrer, suivez le guide :\n{lien}\n\nÀ bientôt,\n{Association}", ['adherent' => "Nom d'artiste", 'lien' => 'Adresse du guide de démarrage, indispensable']],
    'j30' => ['Relance, 30 jours avant', 'Part 30 jours avant la fin de la cotisation.', 'Votre cotisation se termine bientôt', "Bonjour {adherent},\n\nVotre cotisation à {association} se termine le {date}. Renouvelez-la pour garder votre site en ligne.\n\n{renouveler}\n\nSi vous venez de renouveler, ignorez ce message.\n\n{Association}", REMINDER_MARKS],
    'j7' => ['7 jours avant', 'Part 7 jours avant la fin de la cotisation.', 'Plus que quelques jours pour renouveler', "Bonjour {adherent},\n\nVotre cotisation à {association} se termine le {date}.\n\n{renouveler}\n\nSi vous venez de renouveler, ignorez ce message.\n\n{Association}", REMINDER_MARKS],
    'retard' => ['À la fin', 'Part juste après la fin de la cotisation.', 'Votre cotisation est terminée', "Bonjour {adherent},\n\nVotre cotisation à {association} a pris fin le {date}. Votre site reste en ligne {delai} jours après cette date, le temps de renouveler.\n\n{renouveler}\n\nSi vous venez de renouveler, ignorez ce message.\n\n{Association}", REMINDER_MARKS],
    'dernier' => ['Avant le masquage', 'Part dans les derniers jours du délai de grâce.', 'Votre site va être masqué', "Bonjour {adherent},\n\nVotre cotisation à {association} a pris fin le {date}. Sans renouvellement, votre site sera masqué au public dans les prochains jours. Rien ne sera effacé.\n\n{renouveler}\n\nSi vous venez de renouveler, ignorez ce message.\n\n{Association}", REMINDER_MARKS],
];
/** Repères communs à tous les messages. */
const MAIL_MARKS = ['association' => "Nom de l'association", 'Association' => 'Le même, avec une majuscule', 'nom' => 'Nom du site'];
function renew_line(): string { return setting('lien_association') ? 'Pour renouveler : ' . setting('lien_association') : ''; }
/** Remplace les repères en une seule passe : un nom d'adhérent ne peut pas en contenir un autre. */
function fill_mail(string $subject, string $text, array $v): array {
    $m = [];
    foreach ($v + ['association' => asso(), 'Association' => asso(true), 'nom' => setting('nom'), 'delai' => setting('delai'), 'renouveler' => renew_line()] as $k => $x) $m['{' . $k . '}'] = (string) $x;
    return [trim((string) preg_replace('~\s+~u', ' ', strtr($subject, $m))), trim((string) preg_replace('~\n{3,}~', "\n\n", strtr($text, $m)))];
}
function sample_marks(): array { return ['adherent' => 'Camille Aubrac', 'date' => day(date('Y-m-d', strtotime('+30 days'))), 'lien' => url('/exemple')]; }
/** Objet et texte d'un message automatique, tels que l'association les a réglés. */
function template(string $k, array $v): array {
    return fill_mail(setting("mail_{$k}_objet") ?: TEMPLATES[$k][2], setting("mail_{$k}_texte") ?: TEMPLATES[$k][3], $v);
}
/** Où arrivent les messages de la page Contact. */
function contact_to(): string { return setting('contact_email') ?: (filter_var(setting('legal_email'), FILTER_VALIDATE_EMAIL) ? setting('legal_email') : ''); }
function news_sign(int $id): string { return substr(hash_hmac('sha256', "annonces $id", config('cle')), 0, 32); }
function news_link(int $id): string { return url("/annonces?m=$id&s=" . news_sign($id)); }

/** Met un message en file. */
function queue_mail(string $kind, string $to, string $subject, string $text, array $headers = [], string $reply = ''): int {
    run('INSERT INTO mails (kind, recipient, subject, body, headers, reply_to) VALUES (?, ?, ?, ?, ?, ?)', [$kind, $to, mb_substr($subject, 0, 300), $text, json_encode($headers), $reply]);
    return last_id();
}
/** Envoie dès que la réponse est partie. En cas d'échec, la tâche planifiée réessaie. */
function send_mail(string $kind, string $to, string $subject, string $text, string $reply = ''): bool {
    if (!can_mail()) return false;
    $id = queue_mail($kind, $to, $subject, $text, [], $reply);
    if (PHP_SAPI === 'cli') return deliver($id);
    later(fn() => deliver($id));
    return true;
}
function deliver(int $id): bool {
    // Réservé avant l'envoi : deux tâches simultanées n'envoient pas deux fois.
    if (run("UPDATE mails SET status = 'envoi', attempts = attempts + 1 WHERE id = ? AND status = 'attente'", [$id])->rowCount() !== 1) return false;
    $m = row('SELECT * FROM mails WHERE id = ?', [$id]);
    try {
        transport($m);
        run("UPDATE mails SET status = 'envoyé', sent_at = NOW(), error = ''" . (in_array($m['kind'], ['compte', 'securite'], true) ? ", body = '(contenu effacé après l''envoi)'" : '') . ' WHERE id = ?', [$id]);
        return true;
    } catch (Throwable $e) {
        run('UPDATE mails SET status = ?, error = ? WHERE id = ?', [$m['attempts'] >= 4 ? 'échec' : 'attente', mb_substr($e->getMessage(), 0, 500), $id]);
        error_log('E-mail ' . $id . ' : ' . $e->getMessage());
        return false;
    }
}
function transport(array $m): void {
    if (setting('mail_mode') === 'fichier') { // Essais seulement : rien ne part.
        file_put_contents(ROOT . '/data/journaux/mails.txt', json_encode($m, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
        return;
    }
    $p = new PHPMailer(true);
    $p->CharSet = 'UTF-8';
    $p->Encoding = 'base64';
    $p->XMailer = ' ';
    $p->Timeout = 15;
    if (setting('mail_mode') === 'smtp') {
        $p->isSMTP();
        $p->Host = setting('smtp_hote');
        $p->Port = (int) setting('smtp_port');
        $p->SMTPSecure = $p->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
        $p->SMTPAuth = true;
        $p->Username = setting('smtp_compte');
        $p->Password = unseal(setting('smtp_secret'));
    } else $p->isMail();
    $p->setFrom(setting('mail_from'), setting('nom'));
    $p->addAddress($m['recipient']);
    if ($m['reply_to']) $p->addReplyTo($m['reply_to']);
    $p->Subject = $m['subject'];
    $p->isHTML(true);
    $p->Body = mail_html($m['body']);
    $p->AltBody = $m['body'];
    foreach (json_decode($m['headers'], true) ?: [] as $k => $v) $p->addCustomHeader($k, $v);
    $p->send();
}
/** Vide une partie de la file, sans dépasser le rythme accepté par l'hébergeur. */
function flush_mails(int $max): int {
    if (!can_mail()) return 0;
    run("UPDATE mails SET status = 'attente' WHERE status = 'envoi' AND created_at < NOW() - INTERVAL 2 HOUR");
    $room = (int) setting('mail_par_heure') - (int) val("SELECT COUNT(*) FROM mails WHERE sent_at > NOW() - INTERVAL 1 HOUR");
    $n = 0;
    foreach (rows("SELECT id FROM mails WHERE status = 'attente' ORDER BY kind = 'annonce', attempts, id LIMIT " . max(0, min($max, $room))) as $r) $n += (int) deliver((int) $r['id']);
    return $n;
}
