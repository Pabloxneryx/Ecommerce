<?php
declare(strict_types=1);

/**
 * Première installation. Un code écrit dans un fichier, lisible seulement par FTP, prouve que la personne
 * possède l'hébergement : personne d'autre ne peut installer le site à sa place. Une fois config.php écrit, cette page disparaît.
 */
function install(): never {
    $dir = ROOT . '/data';
    $problems = [];
    if (!is_writable($dir)) $problems[] = 'Le dossier « data » n\'est pas accessible en écriture.';
    if (!is_writable(ROOT . '/config')) $problems[] = 'Le dossier « config » n\'est pas accessible en écriture.';
    foreach (['pdo_mysql', 'gd', 'sodium', 'mbstring', 'openssl', 'zip', 'zlib'] as $x) if (!extension_loaded($x)) $problems[] = "L'extension PHP « $x » manque.";
    $key = "$dir/code-installation.txt";
    if (!$problems && !is_file($key)) file_put_contents($key, 'Code à recopier dans la page d\'installation : ' . strtoupper(bin2hex(random_bytes(8))) . "\n");
    $f = new Form('installer');
    if ($f->posted() && !$problems) {
        if (!same_origin()) { http_response_code(403); exit('Envoi refusé.'); }
        usleep(500_000);
        preg_match('~: ([0-9A-F]{16})~', (string) file_get_contents($key), $m);
        if (!hash_equals($m[1] ?? 'absent', strtoupper(str_replace(' ', '', $f->raw('code'))))) $f->errors['code'] = 'Ce code ne correspond pas au fichier.';
        $db = ['hote' => $f->text('db_hote', 200, "Indiquez l'adresse du serveur."), 'port' => 3306, 'nom' => $f->text('db_nom', 64, 'Indiquez le nom de la base.'), 'compte' => $f->text('db_compte', 64, "Indiquez l'utilisateur."), 'secret' => posted_text('db_secret')];
        foreach (['hote', 'nom'] as $k) if ($db[$k] !== '' && !preg_match('~^[\w.-]+$~D', $db[$k])) $f->errors["db_$k"] = 'Caractères non acceptés.';
        $url = rtrim(strtolower($f->text('url', 200, "Indiquez l'adresse du site.")), '/');
        if ($url && !preg_match('~^https?://[a-z0-9.-]+(:\d+)?$~D', $url)) $f->errors['url'] = 'Sous la forme https://artistes.exemple.fr, sans rien après.';
        $base = strtolower($f->text('base', 200));
        if ($base && !preg_match('~^[a-z0-9-]+(\.[a-z0-9-]+)+$~D', $base)) $f->errors['base'] = 'Sous la forme exemple.fr.';
        $email = $f->email();
        $name = $f->text('name', 120, 'Indiquez votre nom.');
        $pwd = posted_text('password');
        if ($e = pw_error($pwd, $email, $name, true)) $f->errors['password'] = $e;
        if ($f->valid()) {
            try {
                db(connect($db));
                if (val("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'users'")) throw new DomainException('Cette base contient déjà une table « users ». Utilisez une base vide, ou remettez en place votre fichier config.php.');
                migrate();
                run("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')", [$email, $name, pw_hash($pwd)]);
                $c = ['url' => $url, 'base' => $base, 'proxy' => is_https() && !in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true) && (string) ($_SERVER['SERVER_PORT'] ?? '') !== '443', 'cle' => sodium_bin2hex(random_bytes(32)), 'base_de_donnees' => $db];
                $php = "<?php\n// Écrit par l'installation. Gardez une copie de ce fichier en lieu sûr : sans la clé, les secrets de la base sont illisibles.\nreturn " . var_export($c, true) . ";\n";
                if (file_put_contents(ROOT . '/config/config.php', $php, LOCK_EX) === false) throw new DomainException('Le fichier config.php n\'a pas pu être écrit.');
                @chmod(ROOT . '/config/config.php', 0600);
                foreach (['images', 'certificats', 'sauvegardes', 'cache', 'journaux'] as $d) if (!is_dir("$dir/$d")) mkdir("$dir/$d", 0700, true);
                if (function_exists('opcache_invalidate')) @opcache_invalidate(ROOT . '/config/config.php', true);
                unlink($key);
                redirect('/connexion?vers=/admin');
            } catch (DomainException $e) { $f->fail($e->getMessage()); }
            catch (PDOException $e) { error_log((string) $e); $f->fail('La base refuse la connexion ou la création des tables. Vérifiez les quatre informations. Réponse du serveur : ' . mb_substr($e->getMessage(), 0, 200)); }
        }
    }
    header('Cache-Control: no-store');
    document('Installation', function () use ($f, $problems) {
        echo '<main class="wrap narrow page"><h1>Installation</h1>';
        if ($problems) { echo '<p class="notice bad">', implode('<br>', array_map('h', $problems)), '</p></main>'; return; }
        echo '<p class="lead">Cinq minutes. Ces informations se trouvent dans l\'espace client OVH, sauf le code, qui est dans un fichier déposé sur votre hébergement.</p>';
        if (!is_https()) echo '<p class="notice bad">Cette page n\'est pas en HTTPS : vos mots de passe circuleraient en clair. Activez d\'abord le certificat SSL chez OVH.</p>';
        $f->open();
        $f->field("Code d'installation", 'code', ['required' => true, 'autocomplete' => 'off', 'hint' => 'Dans le fichier data/code-installation.txt, à ouvrir avec votre logiciel FTP.']);
        echo '<h2>Base de données</h2>';
        $f->field('Serveur', 'db_hote', ['required' => true, 'placeholder' => 'nomdelabase.mysql.db', 'autocomplete' => 'off']);
        $f->field('Nom de la base', 'db_nom', ['required' => true, 'autocomplete' => 'off']);
        $f->field('Utilisateur', 'db_compte', ['required' => true, 'autocomplete' => 'off']);
        $f->field('Mot de passe de la base', 'db_secret', ['type' => 'password', 'required' => true, 'autocomplete' => 'off']);
        echo '<h2>Adresses</h2>';
        $f->field('Adresse du site', 'url', ['required' => true, 'value' => (is_https() ? 'https' : 'http') . '://' . preg_replace('~[^a-z0-9.:-]~', '', strtolower($_SERVER['HTTP_HOST'] ?? ''))]);
        $f->field('Domaine des artistes', 'base', ['placeholder' => 'atelierdesbeauxarts.fr', 'hint' => 'Pour les adresses comme leamartin.atelierdesbeauxarts.fr. Vide si vous n\'en voulez pas.']);
        echo '<h2>Votre compte</h2>';
        $f->field('Votre nom', 'name', ['required' => true, 'maxlength' => 120, 'autocomplete' => 'name']);
        $f->field('E-mail', 'email', ['type' => 'email', 'required' => true, 'autocomplete' => 'username']);
        $f->field('Mot de passe', 'password', ['type' => 'password', 'required' => true, 'minlength' => 14, 'maxlength' => 200, 'autocomplete' => 'new-password', 'hint' => '14 caractères au minimum. Quatre mots sans rapport font un bon mot de passe.']);
        $f->status();
        $f->submit('Installer');
        echo '</form></main>';
    }, ['noindex' => true]);
}
