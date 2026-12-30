<?php
declare(strict_types=1);
require_once __DIR__ . '/admin.php';

/** Lit une liste « Nom ; e-mail ; date facultative », collée ou issue d'un tableur. Renvoie [personnes, lignes refusées]. */
function read_members(string $text): array {
    if (!mb_check_encoding($text, 'UTF-8')) $text = mb_convert_encoding($text, 'UTF-8', 'Windows-1252');
    $people = []; $bad = [];
    foreach (preg_split('~\R~u', str_replace("\u{feff}", '', $text)) as $n => $line) {
        if (trim($line, " \t;,") === '') continue;
        $sep = str_contains($line, ';') ? ';' : (str_contains($line, "\t") ? "\t" : ',');
        $parts = array_map(fn($x) => trim((string) preg_replace("~^'(?=[=+@-])~", '', trim((string) $x))), str_getcsv($line, $sep, '"', ''));
        $email = ''; $at = null; $until = null;
        foreach ($parts as $i => $x) {
            if ($at === null && filter_var($x, FILTER_VALIDATE_EMAIL) && strlen($x) <= 254) { $email = mb_strtolower($x); $at = $i; }
            elseif ($until === null && preg_match('~^(\d{1,2})/(\d{1,2})/(20\d\d)$~D', $x, $m)) $until = [$i, sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1])];
            elseif ($until === null && preg_match('~^20\d\d-\d\d-\d\d$~D', $x)) $until = [$i, $x];
        }
        if ($at === null) { if ($n > 0 || !preg_match('~mail|courriel~i', $line)) $bad[] = $line; continue; } // La première ligne peut être un titre de colonnes.
        // Le nom est avant l'e-mail, en une ou deux colonnes ; sinon juste après.
        $before = array_filter(array_slice($parts, 0, $at), fn($x) => $x !== '' && $x !== ($until[1] ?? null));
        $name = trim(implode(' ', $before) ?: ($parts[$at + 1] ?? ''));
        if ($until && !real_day($until[1])) { $bad[] = $line; continue; }
        if ($name === '' || mb_strlen($name) > 120) { $bad[] = $line; continue; }
        $people[$email] = [(string) preg_replace('~[\s\p{C}]+~u', ' ', $name), $until[1] ?? null];
    }
    return [$people, $bad];
}
function member_state(array $m): string {
    $d = (int) $m['days'];
    if ($d < 0) return -$d > (int) setting('delai') ? tag('Terminée', 'bad') : tag('Délai de grâce', 'warn');
    return $d <= 30 ? tag('Bientôt terminée', 'warn') : tag('À jour', 'good');
}
/** Relance manuelle : une seule par jour et par personne. */
function remind_now(array $m): bool {
    $kind = reminder_kind((int) $m['days']);
    if (!$kind || !allow("relance:{$m['id']}", 1, 1440)) return false;
    run('INSERT IGNORE INTO reminders (member_id, paid_until, kind) VALUES (?, ?, ?)', [$m['id'], $m['paid_until'], $kind]);
    send_reminder($m, $kind);
    return true;
}
const MEMBER = 'SELECT m.*, DATEDIFF(m.paid_until, CURDATE()) AS days, s.name AS site, s.slug, s.subdomain FROM members m LEFT JOIN sites s ON s.user_id = m.user_id';

function admin_members(): never {
    require_perm('adherents');
    $f = new Form('ajouter');
    if ($f->posted()) {
        $until = $f->day('paid_until');
        $text = $f->raw('list');
        $up = $_FILES['fichier'] ?? null;
        if (is_array($up) && ($up['error'] ?? 4) === UPLOAD_ERR_OK && is_uploaded_file($up['tmp_name'])) {
            if ($up['size'] > 1_000_000) $f->errors['list'] = 'Fichier trop lourd : 1 Mo au maximum.';
            else {
                $raw = (string) file_get_contents($up['tmp_name']);
                if (str_starts_with($raw, "PK\x03\x04") || str_contains($raw, "\0")) $f->errors['list'] = "C'est un classeur. Dans votre tableur, choisissez Enregistrer sous, puis le format CSV.";
                else $text .= "\n" . $raw;
            }
        }
        [$people, $bad] = read_members(trim($text));
        if (!isset($f->errors['list'])) {
            if ($bad) $f->errors['list'] = 'Il manque un nom, un e-mail ou une date correcte : « ' . implode(' », « ', array_map(fn($l) => mb_substr($l, 0, 60), array_slice($bad, 0, 3))) . ' »' . (count($bad) > 3 ? ' et ' . (count($bad) - 3) . ' autres' : '') . ". Rien n'a été enregistré.";
            elseif (!$people) $f->errors['list'] = 'Ajoutez au moins un adhérent.';
            elseif (count($people) > 1000) $f->errors['list'] = '1 000 personnes au maximum par envoi.';
        }
        if ($f->valid()) {
            $added = tx(function () use ($people, $until) {
                $n = 0;
                foreach ($people as $email => [$name, $own]) $n += run('INSERT INTO members (email, name, code, paid_until) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), paid_until = VALUES(paid_until)', [$email, $name, substr(token(), 0, 22), $own ?? $until])->rowCount() === 1 ? 1 : 0;
                return $n;
            });
            if ($f->has('invite') && can_mail()) {
                $k = array_keys($people);
                foreach (rows('SELECT * FROM members WHERE user_id IS NULL AND invited_at IS NULL AND email IN (' . marks($k) . ')', $k) as $m) invite($m);
                later(fn() => flush_mails(20));
            }
            $n = count($people);
            audit('adherents-enregistres', '', plural($n, 'personne'));
            flash(plural($n, 'adhérent enregistré', 'adhérents enregistrés') . ", dont $added " . ($added > 1 ? 'nouveaux' : 'nouveau') . '.');
            redirect('/admin/adherents');
        }
    }
    if (doing('lot')) {
        $ids = array_slice(array_filter(array_map('intval', (array) ($_POST['ids'] ?? [])), fn($x) => $x > 0), 0, 200);
        $list = $ids ? rows(MEMBER . ' WHERE m.id IN (' . marks($ids) . ')', $ids) : [];
        $act = posted_text('acte');
        if (!$list) flash('Cochez au moins une personne.', 'bad');
        elseif ($act === 'prolonger') {
            $d = posted_text('date');
            if (!real_day($d)) flash('Indiquez la nouvelle date de fin.', 'bad');
            else { run('UPDATE members SET paid_until = ? WHERE id IN (' . marks($ids) . ')', [$d, ...$ids]); audit('cotisations-prolongees', '', plural(count($list), 'personne') . " jusqu'au $d"); flash(plural(count($list), 'cotisation prolongée', 'cotisations prolongées') . " jusqu'au " . day($d) . '.'); }
        } elseif (!can_mail()) flash("L'envoi d'e-mails n'est pas réglé.", 'bad');
        else {
            $n = 0;
            foreach ($list as $m) {
                if ($act === 'inviter' && !$m['user_id'] && $m['days'] >= 0 && allow("invitation:{$m['id']}", 1, 60)) { invite($m); $n++; }
                if ($act === 'relancer') $n += (int) remind_now($m);
            }
            later(fn() => flush_mails(20));
            audit($act === 'inviter' ? 'invitations' : 'relances', '', plural($n, 'message'));
            $skip = count($list) - $n;
            flash(plural($n, 'message mis en file', 'messages mis en file') . '.' . ($skip ? " $skip " . ($skip > 1 ? 'personnes ignorées' : 'personne ignorée') . ($act === 'inviter' ? ' : site déjà créé, cotisation terminée ou invitation récente.' : ' : cotisation à jour ou terminée depuis longtemps, ou déjà relancée aujourd\'hui.') : ''), $n ? 'ok' : 'bad');
        }
        redirect('/admin/adherents' . (get('etat') !== '' ? '?etat=' . rawurlencode(get('etat')) : ''));
    }

    $grace = (int) setting('delai');
    $where = ['1 = 1']; $p = [];
    if (($q = get('q')) !== '') { $where[] = '(m.name LIKE ? OR m.email LIKE ? OR m.note LIKE ?)'; array_push($p, like($q), like($q), like($q)); }
    $where[] = match (get('etat')) { 'a-jour' => 'm.paid_until >= CURDATE()', 'bientot' => 'm.paid_until BETWEEN CURDATE() AND CURDATE() + INTERVAL 30 DAY', 'grace' => "m.paid_until < CURDATE() AND m.paid_until >= CURDATE() - INTERVAL $grace DAY", 'terminee' => 'm.paid_until < CURDATE()', 'sans-site' => 'm.paid_until >= CURDATE() AND m.user_id IS NULL', 'a-inviter' => 'm.paid_until >= CURDATE() AND m.user_id IS NULL AND m.invited_at IS NULL', default => '1 = 1' };
    $order = in_array(get('etat'), ['bientot', 'grace', 'terminee'], true) ? 'm.paid_until, m.name' : 'm.name, m.id';
    [$list, $total, $page, $size] = paged(substr(MEMBER, 0, strpos(MEMBER, ' FROM ')), substr(MEMBER, strpos(MEMBER, ' FROM ')) . ' WHERE ' . implode(' AND ', $where), $p, $order);
    admin('Adhérents', function () use ($f, $list, $total, $page, $size) {
        echo '<details class="box"', $f->posted() || !$total && get('q') === '' && get('etat') === '' ? ' open' : '', '><summary>Ajouter ou mettre à jour des adhérents</summary>';
        $f->open('', 'enctype="multipart/form-data"');
        $f->field('Une personne par ligne', 'list', ['as' => 'textarea', 'rows' => 6, 'placeholder' => "Camille Durand ; camille@exemple.fr\nLéo Petit ; leo@exemple.fr ; 31/08/2027", 'hint' => 'Nom ; e-mail ; date de fin facultative. Une adresse déjà connue voit sa cotisation mise à jour.']);
        echo '<div class="line"><div class="field"><label for="fichier">Ou un fichier CSV</label><input id="fichier" type="file" name="fichier" accept=".csv,.txt,text/csv,text/plain"></div>';
        $f->field('Cotisation valable jusqu\'au', 'paid_until', ['type' => 'date', 'required' => true, 'value' => date('Y-m-d', strtotime('+1 year')), 'hint' => 'Pour les lignes sans date.']);
        echo '</div>';
        if (can_mail()) $f->check('Envoyer leur invitation aux nouvelles personnes', 'invite', false);
        $f->status(); $f->submit('Enregistrer'); echo '</form></details>';

        search_bar('Nom, e-mail ou note', ['' => 'Tout le monde', 'a-jour' => 'Cotisation à jour', 'bientot' => 'Terminée sous 30 jours', 'grace' => 'Délai de grâce', 'terminee' => 'Cotisation terminée', 'sans-site' => 'À jour, sans site', 'a-inviter' => 'Jamais invités']);
        if (!$list) { echo '<p class="empty">Aucun adhérent ne correspond.</p>'; return; }
        echo '<form method="post">', csrf(), '<input type="hidden" name="do" value="lot"><div class="table"><table><thead><tr><th><label class="tick"><input type="checkbox" data-tout="ids[]"><span class="sr-only">Tout cocher</span></label></th><th>', plural($total, 'personne'), '</th><th>Cotisation</th><th>Fin</th><th>Site</th></tr></thead><tbody>';
        foreach ($list as $m) echo '<tr><td><label class="tick"><input type="checkbox" name="ids[]" value="', $m['id'], '"><span class="sr-only">', h($m['name']), '</span></label></td><td><a href="/admin/adherents/', $m['id'], '"><strong>', h($m['name']), '</strong></a><small>', h($m['email']), '</small></td><td>', member_state($m), '</td><td>', h(day($m['paid_until'])), '</td><td>', $m['site'] !== null ? '<a href="/admin/sites/' . $m['user_id'] . '">' . h($m['site']) . '</a>' : ($m['invited_at'] ? 'Invité le ' . h(day($m['invited_at'])) : 'Pas invité'), '</td></tr>';
        echo '</tbody></table></div><div class="bulk"><span>Pour les personnes cochées :</span><button class="btn ghost small" name="acte" value="inviter">Inviter à créer leur site</button><button class="btn ghost small" name="acte" value="relancer">Relancer</button><span class="until"><label class="sr-only" for="lot-date">Nouvelle date de fin</label><input id="lot-date" type="date" name="date"><button class="btn ghost small" name="acte" value="prolonger">Prolonger</button></span></div></form>';
        pager($total, $page, $size);
    }, '<a class="btn ghost small" href="/admin/adherents/export">Exporter la liste</a>');
}
function admin_members_export(): never {
    $u = require_perm('adherents', true);
    audit('export-adherents', $u['email']);
    csv('adherents', ['Nom', 'E-mail', 'Fin de cotisation', 'Site', 'Invité le', 'Note'], array_map(fn($m) => [$m['name'], $m['email'], $m['paid_until'], $m['slug'] ? site_url($m) : '', $m['invited_at'] ? substr($m['invited_at'], 0, 10) : '', $m['note']], rows(MEMBER . ' ORDER BY m.name')));
}
function admin_member(string $id): never {
    require_perm('adherents');
    $m = row(MEMBER . ' WHERE m.id = ?', [(int) $id]) ?? not_found();
    $here = "/admin/adherents/{$m['id']}";
    $f = new Form('fiche');
    if ($f->posted()) {
        $v = [$f->text('name', 120, 'Indiquez un nom.'), $f->email(), $f->day('paid_until'), $f->area('note', 1000)];
        if ($f->valid()) {
            try {
                run('UPDATE members SET name = ?, email = ?, paid_until = ?, note = ? WHERE id = ?', [...$v, $m['id']]);
                audit('adherent-modifie', $m['email'], $v[2] !== $m['paid_until'] ? "Cotisation : {$m['paid_until']} devient {$v[2]}" : '');
                flash('Fiche enregistrée.');
                redirect($here);
            } catch (PDOException $e) { if (!duplicate($e)) throw $e; $f->fail('Une autre personne a déjà cette adresse.', 'email'); }
        }
    }
    if (doing('inviter')) {
        if (!can_mail()) flash("L'envoi d'e-mails n'est pas réglé. Copiez le lien et transmettez-le.", 'bad');
        elseif ($m['user_id'] || $m['days'] < 0) flash("Cette personne a déjà un site, ou sa cotisation est terminée.", 'bad');
        elseif (!allow("invitation:{$m['id']}", 1, 60)) flash('Une invitation est déjà partie il y a moins d\'une heure.', 'bad');
        else { invite($m); later(fn() => flush_mails(5)); audit('invitations', $m['email']); flash('Invitation envoyée.'); }
        redirect($here);
    }
    if (doing('relancer')) {
        if (!can_mail()) flash("L'envoi d'e-mails n'est pas réglé.", 'bad');
        elseif (remind_now($m)) { later(fn() => flush_mails(5)); audit('relances', $m['email']); flash('Relance envoyée.'); }
        else flash('Cotisation à jour ou terminée depuis longtemps, ou relance déjà partie aujourd\'hui.', 'bad');
        redirect($here);
    }
    if (doing('nouveau-code') && !$m['user_id']) { run('UPDATE members SET code = ? WHERE id = ? AND user_id IS NULL', [substr(token(), 0, 22), $m['id']]); audit('lien-invitation', $m['email'], 'Renouvelé'); flash('Nouveau lien créé. L\'ancien ne fonctionne plus.'); redirect($here); }
    if (doing('retirer')) {
        if ($m['user_id']) flash("Cette personne a un site. Supprimez d'abord son compte, ou laissez sa cotisation se terminer.", 'bad');
        else { run('DELETE FROM members WHERE id = ? AND user_id IS NULL', [$m['id']]); audit('adherent-retire', $m['email']); flash("{$m['name']} ne figure plus dans la liste."); redirect('/admin/adherents'); }
        redirect($here);
    }
    admin($m['name'], function () use ($f, $m) {
        echo '<p>', member_state($m), ' ', $m['site'] !== null ? 'Site : <a href="/admin/sites/' . $m['user_id'] . '">' . h($m['site']) . '</a>' : 'Pas encore de site.', !empty($m['no_news']) ? ' ' . tag('Ne veut pas d\'annonces') : '', '</p><div class="two">';
        $f->open();
        $f->field('Nom', 'name', ['required' => true, 'maxlength' => 120, 'value' => $m['name']]);
        $f->field('E-mail', 'email', ['type' => 'email', 'required' => true, 'value' => $m['email'], 'hint' => $m['user_id'] ? "Sert aux relances. L'e-mail de connexion se change sur la fiche du site." : '']);
        $f->field("Cotisation valable jusqu'au", 'paid_until', ['type' => 'date', 'required' => true, 'value' => $m['paid_until']]);
        $f->field('Note interne', 'note', ['as' => 'textarea', 'rows' => 3, 'maxlength' => 1000, 'value' => $m['note'], 'hint' => 'Visible par l\'équipe seulement. La personne peut demander à la lire.']);
        $f->status(); $f->submit('Enregistrer');
        echo '</form><div>';
        if (!$m['user_id']) {
            $link = url('/inscription?code=' . $m['code']);
            echo '<section class="box"><h2>Invitation</h2><p>', $m['invited_at'] ? 'Envoyée le ' . h(stamp($m['invited_at'])) . '.' : 'Pas encore envoyée.', ' Ce lien personnel permet de créer un seul site.</p><p class="code">', h($link), '</p><div class="acts"><button type="button" class="btn ghost small" data-copier="', h($link), '">Copier le lien</button>', action('inviter', 'Envoyer par e-mail', [], '', 'btn ghost small'), action('nouveau-code', 'Remplacer le lien', [], "L'ancien lien ne fonctionnera plus. Continuer ?", 'btn ghost small'), '</div></section>';
        }
        $sent = rows('SELECT kind, sent_at, paid_until FROM reminders WHERE member_id = ? ORDER BY sent_at DESC LIMIT 12', [$m['id']]);
        echo '<section class="box"><h2>Relances</h2>', action('relancer', 'Relancer maintenant', [], '', 'btn ghost small'), $sent ? '<ul class="plain">' : '<p>Aucune relance envoyée.</p>';
        foreach ($sent as $r) echo '<li>', h(stamp($r['sent_at'])), ' : ', h(TEMPLATES[$r['kind']][2] ?? $r['kind']), '</li>';
        echo $sent ? '</ul>' : '', '</section>', $m['user_id'] ? '' : action('retirer', 'Retirer de la liste', [], "Retirer {$m['name']} de la liste des adhérents ?", 'link danger'), '</div></div>';
    });
}
