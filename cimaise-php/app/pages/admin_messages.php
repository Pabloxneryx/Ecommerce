<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

// Messages reçus par la page Contact, messages aux adhérents et textes automatiques.
const NOT_READY = '<p class="notice bad">La base de données doit être mise à jour. Ouvrez <a href="/admin/systeme">État du système</a>.</p>';

function admin_inbox(): never {
    $u = require_perm('messages');
    if (!db_ready(3)) admin('Messages reçus', fn() => print(NOT_READY));
    $id = (int) posted_text('id');
    if (doing('traiter')) { run('UPDATE contact_messages SET closed_at = NOW(), closed_by = ? WHERE id = ? AND closed_at IS NULL', [$u['email'], $id]); redirect('/admin/messages'); }
    if (doing('rouvrir')) { run("UPDATE contact_messages SET closed_at = NULL, closed_by = '' WHERE id = ?", [$id]); redirect('/admin/messages'); }
    if (doing('supprimer')) { run('DELETE FROM contact_messages WHERE id = ?', [$id]); audit('message-supprime', "#$id"); flash('Message supprimé.'); redirect('/admin/messages' . (get('etat') === 'traites' ? '?etat=traites' : '')); }
    $closed = get('etat') === 'traites';
    [$list, $total, $page, $size] = paged('SELECT *', 'FROM contact_messages WHERE closed_at IS ' . ($closed ? 'NOT NULL' : 'NULL'), [], $closed ? 'closed_at DESC' : 'id', 30);
    admin('Messages reçus', function () use ($list, $total, $page, $size, $closed) {
        echo '<nav class="tabs" aria-label="État"><a href="/admin/messages"', $closed ? '' : ' aria-current="page"', '>À traiter</a><a href="?etat=traites"', $closed ? ' aria-current="page"' : '', '>Traités</a></nav>';
        if (!$list) echo '<p class="empty">', $closed ? 'Aucun message traité.' : 'Aucun message en attente.', ' Ils viennent de la page <a href="/contact">Contact</a>.</p>';
        foreach ($list as $m) {
            echo '<article class="box"><h2>', h($m['name']), '</h2><p class="fine">Reçu le ', h(stamp($m['created_at'])), ' de ', h($m['email']), '</p><p class="pre">', h($m['body']), '</p>';
            if ($closed) echo '<p class="fine">Traité le ', h(stamp($m['closed_at'])), ' par ', h($m['closed_by']), '. Effacé un an après.</p>';
            echo '<div class="acts"><a class="btn small" href="mailto:', h(rawurlencode($m['email'])), '?subject=', rawurlencode('Votre message à ' . asso()), '">Répondre par e-mail</a>', $closed ? action('rouvrir', 'Rouvrir', ['id' => $m['id']]) : action('traiter', 'Marquer comme traité', ['id' => $m['id']], '', 'btn ghost small'), action('supprimer', 'Supprimer', ['id' => $m['id']], 'Supprimer ce message ?', 'link danger'), '</div></article>';
        }
        pager($total, $page, $size);
    });
}

const AUDIENCES = [
    'a-jour' => ['Adhérents à jour de cotisation', 'm.paid_until >= CURDATE()'],
    'avec-site' => ['Adhérents à jour qui ont un site', 'm.paid_until >= CURDATE() AND m.user_id IS NOT NULL'],
    'sans-site' => ['Adhérents à jour sans site', 'm.paid_until >= CURDATE() AND m.user_id IS NULL'],
    'termines' => ['Anciens adhérents : cotisation terminée depuis moins d\'un an', 'm.paid_until < CURDATE() AND m.paid_until >= CURDATE() - INTERVAL 1 YEAR'],
];
function audience(string $k, bool $mandatory): array {
    return rows('SELECT m.id, m.name, m.email FROM members m WHERE ' . AUDIENCES[$k][1] . ($mandatory ? '' : ' AND m.no_news = 0') . ' ORDER BY m.id');
}
function broadcast_text(string $body, array $m): string {
    return strtr($body, ['{adherent}' => $m['name'], '{association}' => asso(), '{Association}' => asso(true), '{nom}' => setting('nom')])
        . "\n\n--\n" . 'Vous recevez ce message en tant que membre de ' . asso() . '. Ne plus recevoir ses annonces : ' . news_link((int) $m['id']);
}
function admin_broadcast(): never {
    $u = require_perm('annonces');
    if (!db_ready(3)) admin('Écrire aux adhérents', fn() => print(NOT_READY));
    if (doing('arreter')) {
        $id = (int) posted_text('id');
        $n = run("DELETE FROM mails WHERE broadcast_id = ? AND status IN ('attente', 'échec')", [$id])->rowCount();
        run('UPDATE broadcasts SET recipients = GREATEST(0, CAST(recipients AS SIGNED) - ?) WHERE id = ?', [$n, $id]);
        audit('annonce-arretee', "#$id", plural($n, 'message non envoyé', 'messages non envoyés'));
        flash($n ? plural($n, 'message') . ($n > 1 ? ' ne partiront pas.' : ' ne partira pas.') : 'Tout était déjà parti.');
        redirect('/admin/ecrire');
    }
    $f = new Form('ecrire');
    if ($f->posted()) {
        $subject = $f->text('subject', 150, 'Indiquez un objet.');
        $body = $f->area('body', 20000, 'Écrivez votre message.');
        $to = $f->choice('audience', AUDIENCES, 'Choisissez à qui écrire.');
        $must = $f->has('mandatory');
        $reply = $f->raw('reply') === '' ? '' : $f->email('reply');
        $key = $f->raw('form_key');
        if (!preg_match('~^[0-9a-f]{32}$~D', $key)) $f->error = 'Rechargez la page et recommencez.';
        if (!isset($f->errors['body']) && preg_match_all('~\{[^{}\s]{1,30}\}~u', $body, $x) && $bad = array_diff($x[0], ['{adherent}', '{association}', '{Association}', '{nom}'])) $f->errors['body'] = 'Repère inconnu : ' . implode(', ', array_unique($bad));
        if ($f->valid() && !can_mail()) $f->fail("L'envoi d'e-mails n'est pas réglé.");
        if ($f->valid() && $f->has('essai')) {
            if (!allow("essai:{$u['id']}", 10, 60)) $f->fail('Trop d\'essais. Réessayez dans une heure.');
            else {
                $id = queue_mail('essai', $u['email'], "[Essai] $subject", broadcast_text($body, ['id' => 0, 'name' => $u['name'] ?: 'Prénom Nom']), [], $reply);
                if (deliver($id)) $f->ok = "Essai envoyé à {$u['email']}. Rien n'est parti aux adhérents.";
                else $f->fail('Échec : ' . val('SELECT error FROM mails WHERE id = ?', [$id]));
            }
        } elseif ($f->valid()) {
            $list = audience($to, $must);
            if (!$list) $f->fail('Personne ne correspond à ce choix.', 'audience');
            elseif (!allow('annonce', 10, 1440)) $f->fail('Dix envois ont déjà eu lieu en 24 heures. Réessayez demain.');
            else try {
                tx(function () use ($key, $subject, $body, $to, $must, $list, $u, $reply) {
                    run('INSERT INTO broadcasts (form_key, subject, body, audience, mandatory, recipients, sent_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [$key, $subject, $body, $to, (int) $must, count($list), $u['email']]);
                    $id = last_id();
                    foreach ($list as $m) run('INSERT INTO mails (kind, recipient, subject, body, headers, reply_to, broadcast_id) VALUES (?, ?, ?, ?, ?, ?, ?)', ['annonce', $m['email'], $subject, broadcast_text($body, $m),
                        json_encode(['List-Unsubscribe' => '<' . news_link((int) $m['id']) . '>', 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click']), $reply, $id]);
                });
                audit('annonce', $subject, AUDIENCES[$to][0] . ' : ' . plural(count($list), 'destinataire'));
                later(fn() => flush_mails(20));
                $hours = (int) ceil(count($list) / max(1, (int) setting('mail_par_heure')));
                flash('Message en route vers ' . plural(count($list), 'personne') . ($hours > 1 ? ". Comptez environ $hours heures pour que tout parte." : '.'));
                redirect('/admin/ecrire');
            } catch (PDOException $e) { duplicate($e) ?? throw $e; flash('Ce message était déjà parti : il n\'a pas été envoyé une seconde fois.'); redirect('/admin/ecrire'); }
        }
    }
    admin('Écrire aux adhérents', function () use ($f, $u) {
        $n = [];
        foreach (AUDIENCES as $k => [$l, $where]) { $r = row("SELECT COUNT(*) AS n, COALESCE(SUM(no_news), 0) AS off FROM members m WHERE $where"); $n[$k] = $l . ' : ' . nb($r['n'] - $r['off']) . ($r['off'] > 0 ? ' (+ ' . plural((int) $r['off'], 'désinscrit') . ')' : ''); }
        if (!can_mail()) echo '<p class="notice bad">L\'envoi d\'e-mails n\'est pas encore réglé.</p>';
        $f->open('narrow-form');
        $def = filter_var(contact_to(), FILTER_VALIDATE_EMAIL) ? contact_to() : $u['email'];
        echo '<input type="hidden" name="form_key" value="', h($f->value('form_key') ?: bin2hex(random_bytes(16))), '">';
        $f->field('À qui', 'audience', ['as' => 'select', 'options' => $n, 'value' => 'a-jour']);
        $f->field('Objet', 'subject', ['required' => true, 'maxlength' => 150] + ($f->ok ? ['value' => $f->raw('subject')] : []));
        $f->field('Message', 'body', ['as' => 'textarea', 'rows' => 14, 'required' => true, 'maxlength' => 20000, 'value' => $f->ok ? $f->raw('body') : "Bonjour {adherent},\n\n\n\n{Association}", 'hint' => 'Texte simple ; les adresses web deviennent des liens. {adherent} est remplacé par le nom de chaque personne.']);
        $f->field('Les réponses arrivent à', 'reply', ['type' => 'email', 'value' => $f->ok ? $f->raw('reply') : $def]);
        $f->check('Convocation ou information obligatoire : écrire aussi aux personnes qui ne veulent plus d\'annonces', 'mandatory', $f->ok && $f->has('mandatory'));
        $f->status();
        echo '<div class="acts">'; $f->submit('Envoyer à tous', 'btn', 'data-confirm="Envoyer ce message à toutes les personnes choisies ? Un e-mail parti ne se rattrape pas."');
        echo '<button class="btn ghost" name="essai" value="1">M\'envoyer un essai</button></div></form>';
        $list = rows("SELECT b.*, (SELECT COUNT(*) FROM mails m WHERE m.broadcast_id = b.id AND m.status IN ('attente', 'envoi')) AS wait, (SELECT COUNT(*) FROM mails m WHERE m.broadcast_id = b.id AND m.status = 'échec') AS bad FROM broadcasts b ORDER BY b.id DESC LIMIT 30");
        if (!$list) return;
        echo '<h2>Messages envoyés</h2>';
        foreach ($list as $b) {
            echo '<details class="box"><summary>', h($b['subject']), ' ', $b['wait'] ? tag(nb($b['wait']) . ' en attente', 'warn') : tag('Terminé', 'good'), $b['bad'] ? tag(nb($b['bad']) . ' en échec', 'bad') : '', '</summary><p class="fine">Le ', h(stamp($b['created_at'])), ' par ', h($b['sent_by']), ' : ', h(mb_strtolower(AUDIENCES[$b['audience']][0] ?? '')), ', ', plural((int) $b['recipients'], 'destinataire'), '</p><p class="pre">', h($b['body']), '</p>';
            if ($b['wait'] || $b['bad']) echo action('arreter', 'Arrêter l\'envoi', ['id' => $b['id']], 'Les messages encore en attente ne partiront pas. Continuer ?', 'link danger');
            echo '</details>';
        }
    });
}

function admin_templates(): never {
    require_perm('emails');
    $all = TEMPLATES; $k = isset($all[get('texte')]) ? get('texte') : 'invitation';
    [$label, $when, $subject, $text, $marks] = $all[$k];
    $u = user();
    if (doing('origine')) { run('DELETE FROM settings WHERE name IN (?, ?)', ["mail_{$k}_objet", "mail_{$k}_texte"]); settings(true); audit('texte-email', $label, "Texte d'origine"); flash("Le texte d'origine est remis."); redirect("/admin/emails/textes?texte=$k"); }
    $f = new Form('texte');
    if ($f->posted()) {
        $v = ['objet' => $f->text('objet', 150, 'Indiquez un objet.'), 'texte' => $f->area('texte', 10000, 'Écrivez le message.')];
        foreach ($v as $n => $x) if (!isset($f->errors[$n]) && preg_match_all('~\{[^{}\s]{1,30}\}~u', $x, $m) && $bad = array_diff($m[0], array_map(fn($t) => "{{$t}}", array_keys($marks + MAIL_MARKS)))) $f->errors[$n] = 'Repère inconnu : ' . implode(', ', array_unique($bad));
        foreach ($marks as $n => $d) if ($n === 'lien' && !str_contains($v['texte'], '{lien}')) $f->errors['texte'] = 'Gardez {lien} : sans lui, le message ne sert à rien.';
        if ($f->valid() && $f->has('essai')) {
            if (!can_mail()) $f->fail("L'envoi d'e-mails n'est pas réglé.");
            elseif (!allow("essai:{$u['id']}", 10, 60)) $f->fail('Trop d\'essais. Réessayez dans une heure.');
            else { [$s, $b] = fill_mail($v['objet'], $v['texte'], sample_marks()); $id = queue_mail('essai', $u['email'], "[Essai] $s", $b); deliver($id) ? $f->ok = "Essai envoyé à {$u['email']}. Le texte n'est pas encore enregistré." : $f->fail('Échec : ' . val('SELECT error FROM mails WHERE id = ?', [$id])); }
        } elseif ($f->valid()) {
            foreach ($v as $n => $x) set_setting("mail_{$k}_$n", $x);
            audit('texte-email', $label); flash('Texte enregistré.'); redirect("/admin/emails/textes?texte=$k");
        }
    }
    admin('Textes des e-mails', function () use ($f, $all, $k, $label, $when, $subject, $text, $marks) {
        $o = setting("mail_{$k}_objet") ?: $subject; $t = setting("mail_{$k}_texte") ?: $text; $sent = $f->ok !== '';
        echo '<p class="links"><a href="/admin/emails">E-mails envoyés</a></p><nav class="tabs" aria-label="Message">';
        foreach ($all as $x => [$l]) echo "<a href=\"?texte=$x\"", $x === $k ? ' aria-current="page"' : '', '>', h($l), '</a>';
        echo '</nav><p class="lead">', h($when), '</p><div class="two">';
        $f->open();
        $f->field('Objet', 'objet', ['required' => true, 'maxlength' => 150, 'value' => $sent ? $f->raw('objet') : $o]);
        $f->field('Message', 'texte', ['as' => 'textarea', 'rows' => 14, 'required' => true, 'maxlength' => 10000, 'value' => $sent ? $f->raw('texte') : $t]);
        $f->status();
        echo '<div class="acts">'; $f->submit('Enregistrer'); echo '<button class="btn ghost" name="essai" value="1">M\'envoyer un essai</button></div></form><div><section class="box"><h2>Repères</h2><p>Ils sont remplacés à l\'envoi.</p><dl class="facts one">';
        foreach ($marks + MAIL_MARKS as $n => $d) echo '<div><dt><code>{', $n, '}</code></dt><dd>', h($d), '</dd></div>';
        echo '</dl></section><section class="box"><h2>Ce que reçoit la personne</h2>'; [$s, $b] = fill_mail($sent ? $f->raw('objet') : $o, $sent ? $f->raw('texte') : $t, sample_marks());
        echo '<p><strong>', h($s), '</strong></p><p class="pre">', h($b), '</p></section>';
        if (setting("mail_{$k}_texte")) echo action('origine', 'Revenir au texte d\'origine', [], 'Effacer votre texte et remettre celui d\'origine ?');
        echo '</div></div><p class="fine">Les messages de sécurité (mot de passe, nouvel appareil, double authentification) ne se modifient pas : ils doivent rester exacts.</p>';
    });
}
