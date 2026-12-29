<?php
declare(strict_types=1);

const SLOW_DOWN = 'Trop de tentatives. Réessayez dans quelques minutes.';
function after_sign_in(array $u): string { return is_team($u) && ($u['totp_on'] || !val('SELECT 1 FROM sites WHERE user_id = ?', [$u['id']])) ? '/admin' : '/espace'; }

function sign_up(): never {
    if ($u = user()) redirect(after_sign_in($u));
    if (setting('inscriptions') !== '1') narrow('Créer mon site', fn() => print("<p class=\"empty\">Les inscriptions sont fermées pour le moment. Votre invitation reste valable : revenez un peu plus tard.</p>"));
    $f = new Form('inscription');
    if ($f->posted()) {
        $name = $f->text('name', 80, "Indiquez votre nom d'artiste.");
        $slug = strtolower($f->raw('slug'));
        $disc = $f->raw('discipline');
        $email = $f->email();
        $code = $f->raw('code');
        $pwd = posted_text('password');
        if ($e = pw_error($pwd, $email, $name)) $f->errors['password'] = $e;
        if ($e = slug_error($slug)) $f->errors['slug'] = $e;
        if (!in_array($disc, DISCIPLINES, true)) $f->errors['discipline'] = 'Choisissez une discipline.';
        if (!$f->has('terms')) $f->errors['terms'] = 'Acceptez les conditions pour continuer.';
        if ($f->valid() && !allow('inscription:' . client_key(), 15, 60)) $f->fail(SLOW_DOWN);
        if ($f->valid()) {
            $limit = date('Y-m-d', strtotime('today -' . (int) setting('delai') . ' days'));
            $m = row('SELECT id FROM members WHERE code = ? AND user_id IS NULL AND paid_until >= ?', [$code, $limit]);
            // Le code d'abord : sans invitation valable, on n'apprend rien des comptes ni des adresses.
            if (!$m) $f->fail('Code inconnu, déjà utilisé, ou cotisation expirée.', 'code');
            elseif (!slug_free($slug)) $f->fail('Cette adresse est déjà prise.', 'slug');
            elseif (val('SELECT 1 FROM users WHERE email = ?', [$email])) $f->fail('Un compte existe déjà avec cette adresse.', 'email');
            else try {
                $hash = pw_hash($pwd);
                $u = tx(function () use ($m, $email, $name, $slug, $disc, $hash) {
                    run('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)', [$email, $name, $hash]);
                    $id = last_id();
                    run("INSERT INTO sites (user_id, slug, name, discipline, bio, statement, bio_en, statement_en) VALUES (?, ?, ?, ?, '', '', '', '')", [$id, $slug, $name, $disc]);
                    if (run('UPDATE members SET user_id = ? WHERE id = ? AND user_id IS NULL', [$id, $m['id']])->rowCount() !== 1) throw new DomainException('code');
                    return row('SELECT * FROM users WHERE id = ?', [$id]);
                });
                audit('inscription', $email, "Site $slug", $u);
                start_session($u, true);
                redirect('/espace');
            } catch (DomainException) { $f->fail('Code inconnu, déjà utilisé, ou cotisation expirée.', 'code'); }
            catch (PDOException $e) {
                $k = duplicate($e) ?? throw $e;
                $f->fail($k === 'sites_slug' ? 'Cette adresse est déjà prise.' : 'Un compte existe déjà avec cette adresse.', $k === 'sites_slug' ? 'slug' : 'email');
            }
        }
    }
    narrow('Créer mon site', function () use ($f) {
        $link = setting('lien_association') ? ' <a href="' . h(setting('lien_association')) . '">Voir le site de l\'association</a>' : '';
        echo '<p class="lead">', h(setting('nom')), ' est gratuit et réservé aux adhérents de ', h(asso()), ' à jour de cotisation.', $link, ' Votre site reste un brouillon tant que vous ne le mettez pas en ligne.</p>';
        $addr = bare(url('/*'));
        $f->open('', 'data-inscription');
        $f->field("Code d'invitation", 'code', ['required' => true, 'maxlength' => 40, 'value' => get('code'), 'autocapitalize' => 'none', 'autocomplete' => 'off', 'spellcheck' => 'false', 'hint' => "Il se trouve dans l'invitation envoyée par l'association."]);
        $f->field("Nom d'artiste", 'name', ['required' => true, 'maxlength' => 80, 'autocomplete' => 'name']);
        $f->field('Adresse du site', 'slug', ['required' => true, 'maxlength' => 40, 'autocapitalize' => 'none', 'spellcheck' => 'false', 'hint' => str_replace('*', $f->raw('slug') ?: 'votre-nom', $addr), 'data' => ['adresse' => $addr]]);
        $f->field('Discipline principale', 'discipline', ['as' => 'select', 'required' => true, 'options' => ['' => 'Choisir'] + array_combine(DISCIPLINES, DISCIPLINES)]);
        $f->field('E-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'email']);
        $f->field('Mot de passe', 'password', ['type' => 'password', 'required' => true, 'minlength' => 10, 'maxlength' => 200, 'autocomplete' => 'new-password', 'hint' => '10 caractères au minimum. Trois ou quatre mots sans rapport font un bon mot de passe.']);
        $f->check("J'accepte les <a href=\"/legal/conditions\" target=\"_blank\">conditions d'utilisation</a> et je présente mes propres œuvres.", 'terms', false, 'required', true);
        $f->status();
        $f->submit('Créer mon site');
        echo '</form><p>Déjà un compte ? <a href="/connexion">Se connecter</a></p>';
    }, ['noindex' => (bool) get('code')]);
}

function sign_in(): never {
    $to = safe_path($_GET['vers'] ?? null, '');
    if ($u = user()) redirect($to ?: after_sign_in($u));
    $f = new Form('connexion');
    if ($f->posted()) {
        $email = mb_strtolower(substr($f->raw('email'), 0, 254));
        $u = row('SELECT * FROM users WHERE email = ? AND disabled = 0', [$email]);
        // Un appareil déjà connu a son propre compteur : un tiers ne peut pas bloquer le vrai titulaire.
        $known = $u && known_device((int) $u['id']);
        $key = 'connexion:' . ($known ? 'connu:' : '') . sha($email);
        if (!allow($key, 8, 15) || !allow('connexion-ip:' . client_key(), 40, 15)) {
            audit('connexion-bloquee', $email, 'Trop de tentatives', null);
            $f->fail(SLOW_DOWN);
        } elseif (!pw_check(posted_text('password'), $u['password_hash'] ?? null)) {
            audit('connexion-refusee', $email, '', null);
            usleep(random_int(100, 300) * 1000);
            $f->fail('Adresse e-mail ou mot de passe incorrect.');
        } else {
            forgive($key);
            if (password_needs_rehash($u['password_hash'], pw_algo())) run('UPDATE users SET password_hash = ? WHERE id = ?', [pw_hash(posted_text('password')), $u['id']]);
            start_session($u, !$u['totp_on']);
            redirect($u['totp_on'] ? '/connexion/code' . ($to ? '?vers=' . rawurlencode($to) : '') : ($to ?: after_sign_in($u)));
        }
    }
    narrow('Connexion', function () use ($f) {
        $f->open();
        $f->field('E-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'username']);
        $f->field('Mot de passe', 'password', ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password']);
        $f->status();
        $f->submit('Se connecter');
        echo '</form><p><a href="/mot-de-passe-oublie">Mot de passe oublié</a></p><p>Pas encore de compte ? <a href="/inscription">Créer mon site</a></p>';
    }, ['noindex' => true]);
}
function sign_in_code(): never {
    $s = session();
    if (!$s || $s['complete']) redirect('/connexion');
    $f = new Form('code');
    if ($f->posted()) {
        if (!allow("code:{$s['id']}", 6, 15)) { audit('connexion-bloquee', $s['email'], 'Trop de codes', $s); $f->fail(SLOW_DOWN); }
        elseif (!second_factor($s, $f->raw('code'))) { audit('code-refuse', $s['email'], '', $s); $f->fail('Code incorrect ou déjà utilisé.', 'code'); }
        else {
            forgive("code:{$s['id']}");
            $u = row('SELECT * FROM users WHERE id = ?', [$s['id']]);
            start_session($u, true);
            redirect(safe_path($_GET['vers'] ?? null, after_sign_in($u)));
        }
    }
    narrow('Second code', function () use ($f) {
        echo "<p class=\"lead\">Ouvrez votre application d'authentification et recopiez le code à six chiffres. Sans téléphone, utilisez un code de secours.</p>";
        $f->open();
        $f->field('Code', 'code', ['required' => true, 'maxlength' => 12, 'inputmode' => 'text', 'autocomplete' => 'one-time-code', 'autofocus' => true, 'spellcheck' => 'false']);
        $f->submit('Continuer');
        echo '</form>', action('annuler', 'Changer de compte', [], '', 'link', 'formaction="/deconnexion"');
    }, ['noindex' => true]);
}
function sign_out(): never { if (method() === 'POST') end_session(); redirect('/'); }

function forgot(): never {
    $f = new Form('oubli');
    if ($f->posted()) {
        $email = $f->email();
        if ($f->valid() && (!allow('oubli:' . sha($email), 3, 60) || !allow('oubli-ip:' . client_key(), 15, 60))) $f->fail(SLOW_DOWN);
        if ($f->valid()) {
            $u = row('SELECT id, email FROM users WHERE email = ? AND disabled = 0', [$email]);
            // Même réponse dans tous les cas, et l'envoi part après elle : rien ne dit si le compte existe.
            if ($u) {
                audit('mot-de-passe-demande', $email, '', null);
                send_mail('compte', $email, 'Nouveau mot de passe ' . setting('nom'), "Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable une heure) :\n" . reset_link((int) $u['id'], 1) . "\n\nSi vous n'avez rien demandé, ignorez ce message.");
            }
            $f->ok = "Si un compte existe avec cette adresse, un lien vient d'y être envoyé. Il est valable une heure.";
        }
    }
    narrow('Mot de passe oublié', function () use ($f) {
        if ($f->ok) { echo '<p class="notice ok" role="status">', h($f->ok), '</p>'; return; }
        echo '<p class="lead">Indiquez l\'e-mail de votre compte pour recevoir un lien.</p>';
        if (!can_mail()) echo '<p class="notice bad">L\'envoi d\'e-mails n\'est pas encore activé. Demandez un lien à l\'association.</p>';
        $f->open();
        $f->field('E-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'email']);
        $f->status();
        $f->submit('Recevoir le lien');
        echo '</form>';
    }, ['noindex' => true]);
}
function reset_password(): never {
    $f = new Form('nouveau');
    $t = $f->posted() ? $f->raw('jeton') : get('jeton');
    $u = $t ? row('SELECT u.* FROM password_resets r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ? AND r.expires_at > NOW() AND u.disabled = 0', [sha($t)]) : null;
    if ($f->posted() && $u) {
        $pwd = posted_text('password');
        if ($e = pw_error($pwd, $u['email'], $u['name'], is_team($u))) $f->errors['password'] = $e;
        if ($f->valid() && run('DELETE FROM password_resets WHERE token_hash = ?', [sha($t)])->rowCount() === 1) {
            run('UPDATE users SET password_hash = ? WHERE id = ?', [pw_hash($pwd), $u['id']]);
            kill_sessions((int) $u['id']);
            audit('mot-de-passe-change', $u['email'], 'Par lien reçu', $u);
            if ($u['last_login_at']) send_mail('securite', $u['email'], 'Votre mot de passe a changé', "Bonjour,\n\nLe mot de passe de votre compte " . setting('nom') . " vient d'être changé. Tous les appareils ont été déconnectés.\n\nSi ce n'est pas vous, écrivez tout de suite à l'association.");
            // Le second facteur reste demandé : un accès à la messagerie ne suffit pas.
            start_session($u, !$u['totp_on']);
            redirect($u['totp_on'] ? '/connexion/code' : (is_team($u) ? '/espace/securite?obligatoire=1' : '/espace'));
        }
    }
    narrow('Nouveau mot de passe', function () use ($f, $t, $u) {
        if (!$u) { echo '<p>Ce lien a expiré, a déjà servi ou est incomplet. <a href="/mot-de-passe-oublie">Demander un nouveau lien</a></p>'; return; }
        $min = is_team($u) ? 14 : 10;
        $f->open();
        echo '<input type="hidden" name="jeton" value="', h($t), '"><input type="email" name="u" value="', h($u['email']), '" autocomplete="username" hidden>';
        $f->field('Nouveau mot de passe', 'password', ['type' => 'password', 'required' => true, 'minlength' => $min, 'maxlength' => 200, 'autocomplete' => 'new-password', 'hint' => "$min caractères au minimum. Trois ou quatre mots sans rapport font un bon mot de passe."]);
        $f->status();
        $f->submit('Enregistrer');
        echo '</form>';
    }, ['noindex' => true, 'secret' => true]);
}
/** Mot de passe (et code) redemandés avant une action sensible. */
function confirm_identity(): never {
    $u = require_user();
    $to = safe_path($_GET['vers'] ?? null, '/espace');
    $f = new Form('confirmer');
    if ($f->posted()) {
        if (!allow("confirmer:{$u['id']}", 8, 15)) $f->fail(SLOW_DOWN);
        elseif (!pw_check(posted_text('password'), $u['password_hash'])) { audit('confirmation-refusee', $u['email']); $f->fail('Mot de passe incorrect.', 'password'); }
        elseif ($u['totp_on'] && !second_factor($u, $f->raw('code'))) { audit('confirmation-refusee', $u['email'], 'Code'); $f->fail('Code incorrect ou déjà utilisé. Attendez le suivant.', 'code'); }
        else {
            run('UPDATE sessions SET confirmed_at = NOW() WHERE id = ?', [$u['sid']]);
            redirect($to);
        }
    }
    narrow('Confirmez que c\'est vous', function () use ($f, $u) {
        echo '<p class="lead">Cette partie est sensible. Votre identité est demandée à nouveau, pour trente minutes.</p>';
        $f->open();
        echo '<input type="email" name="u" value="', h($u['email']), '" autocomplete="username" hidden>';
        $f->field('Mot de passe', 'password', ['type' => 'password', 'required' => true, 'autocomplete' => 'current-password', 'autofocus' => true]);
        if ($u['totp_on']) $f->field("Code de l'application", 'code', ['required' => true, 'maxlength' => 12, 'autocomplete' => 'one-time-code', 'hint' => 'Si vous venez de vous connecter, attendez le code suivant.']);
        $f->status();
        $f->submit('Continuer');
        echo '</form>';
    }, ['noindex' => true]);
}
