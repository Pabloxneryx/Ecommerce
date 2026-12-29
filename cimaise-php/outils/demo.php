<?php
declare(strict_types=1);
// Crée trois artistes fictifs, en ligne, pour essayer le site : php outils/demo.php
// Pour les effacer : php outils/demo.php effacer
require __DIR__ . '/commun.php';
if (($argv[1] ?? '') === 'effacer') {
    foreach (rows("SELECT id, email FROM users WHERE email LIKE '%@demo.invalid'") as $u) { delete_account((int) $u['id']); echo $u['email'], " effacé\n"; }
    run("DELETE FROM members WHERE email LIKE '%@demo.invalid'");
    exit;
}
$password = getenv('DEMO_PASSWORD') ?: substr(token(), 0, 14);
$artists = [
  [
    'site' => [ 'slug' => "ines-valmorel", 'name' => "Inès Valmorel", 'discipline' => "Peinture", 'city' => "Sète", 'tagline' => "Peintures à l'huile, entre l'étang et la mer.", 'layout' => "accrochage", 'palette' => "platre", 'font' => "syne",
      'bio' => "Inès Valmorel peint à Sète, dans un ancien atelier de voilerie.\n\nArtiste fictive créée pour la démonstration.", 'statement' => "Je pars de croquis faits dehors, puis je travaille de mémoire. Il ne reste que les grandes masses et l'heure qu'il était." ],
    'works' => [
      ["ines-1", 1280, 1600, "Marée basse", "2025", "Huile sur toile", 100, 80, "Littoral", 180000, "disponible", "Peinte en trois séances, à partir d'un carnet tenu sur la plage de la Corniche."],
      ["ines-2", 1600, 1280, "Midi, volets clos", "2024", "Huile sur toile", 80, 100, "Façades", 160000, "reservee", ""],
      ["ines-3", 1280, 1600, "La lampe", "2024", "Huile sur toile", 50, 40, "Façades", 75000, "disponible", ""],
      ["ines-4", 1600, 1200, "Colline au soleil rouge", "2023", "Huile sur bois", 60, 80, "Littoral", null, "vendue", ""],
    ],
    'shows' => [[2025, "Heures pleines", "Galerie du Quai", "Sète", "personnelle"], [2023, "Paysages du Sud", "Espace des Halles", "Montpellier", "collective"]],
  ],
  [
    'site' => [ 'slug' => "tomas-keriven", 'name' => "Tomas Keriven", 'discipline' => "Gravure et estampe", 'city' => "Douarnenez", 'tagline' => "Eaux-fortes et relevés imaginaires.", 'layout' => "cartel", 'palette' => "blanc", 'font' => "garamond", 'cadre' => "noir",
      'bio' => "Tomas Keriven grave et tire ses planches à Douarnenez.\n\nArtiste fictif créé pour la démonstration.", 'statement' => "Chaque planche est la carte d'un lieu où je ne suis pas allé." ],
    'works' => [
      ["tomas-1", 1600, 1200, "Relevé nº 4", "2024", "Eau-forte, 30 exemplaires", 30, 40, "Relevés", 24000, "disponible", ""],
      ["tomas-2", 1600, 1200, "Houle de nord-ouest", "2025", "Eau-forte, 20 exemplaires", 30, 40, "", 26000, "disponible", ""],
      ["tomas-3", 1200, 1600, "Relevé nº 7", "2024", "Eau-forte, 30 exemplaires", 40, 30, "Relevés", 24000, "disponible", ""],
      ["tomas-4", 1600, 1600, "Trois sommets", "2023", "Pointe sèche", 25, 25, "", null, "hors-vente", ""],
    ],
    'shows' => [[2024, "Papiers d'hiver", "Maison de l'estampe", "Quimper", "collective"]],
  ],
  [
    'site' => [ 'slug' => "maud-estephe", 'name' => "Maud Estèphe", 'discipline' => "Collage", 'city' => "Lyon", 'tagline' => "Papiers peints à la gouache, découpés, posés.", 'layout' => "mosaique", 'palette' => "outremer", 'font' => "grotesque",
      'bio' => "Maud Estèphe découpe, assemble et recommence, à Lyon.\n\nArtiste fictive créée pour la démonstration.", 'statement' => "Je peins mes papiers avant de les découper. La couleur vient d'abord, la forme suit les ciseaux." ],
    'works' => [
      ["maud-1", 1200, 1600, "Jardin de poche", "2025", "Papiers découpés", 40, 30, "", null, "vendue", ""],
      ["maud-2", 1600, 1600, "Conversation", "2025", "Papiers découpés", 50, 50, "", 65000, "disponible", ""],
      ["maud-3", 1600, 1200, "Deux ponts", "2024", "Papiers découpés", 30, 40, "", 48000, "disponible", ""],
      ["maud-4", 1200, 1600, "Fleur unique", "2024", "Papiers découpés", 40, 30, "", 48000, "disponible", ""],
    ],
    'shows' => [[2025, "Ciseaux", "Atelier 12", "Lyon", "personnelle"]],
  ],
];
foreach ($artists as ['site' => $s, 'works' => $works, 'shows' => $shows]) {
    $email = "{$s['slug']}@demo.invalid";
    if (val('SELECT 1 FROM users WHERE email = ?', [$email]) || !slug_free($s['slug'])) { echo "{$s['name']} existe déjà.\n"; continue; }
    tx(function () use ($s, $works, $shows, $email, $password) {
        run('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)', [$email, $s['name'], pw_hash($password)]);
        $uid = last_id();
        $s += ['user_id' => $uid, 'published' => 1, 'bio_en' => '', 'statement_en' => ''];
        run('INSERT INTO sites (' . implode(', ', array_keys($s)) . ') VALUES (' . marks($s) . ')', array_values($s));
        run('INSERT INTO members (name, email, paid_until, code, user_id) VALUES (?, ?, CURDATE() + INTERVAL 1 YEAR, ?, ?)', [$s['name'], $email, substr(token(), 0, 22), $uid]);
        foreach ($works as $i => [$img, $w, $h, $title, $year, $tech, $height, $width, $series, $price, $status, $text]) {
            run("INSERT INTO artworks (user_id, position, title, year, technique, height, width, series, price_cents, status, description, description_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')", [$uid, $i + 1, $title, $year, $tech, $height, $width, $series, $price, $status, $text]);
            $aid = last_id(); $id = bin2hex(random_bytes(16)); $bytes = 0;
            foreach (['l', 'm'] as $k) { $d = file_get_contents(ROOT . "/public/demo/$img-$k.jpg"); store(image_file($id, $k), $d); $bytes += strlen($d); }
            run('INSERT INTO images (id, user_id, artwork_id, position, width, height, bytes) VALUES (?, ?, ?, 0, ?, ?, ?)', [$id, $uid, $aid, $w, $h, $bytes]);
        }
        foreach ($shows as $e) run('INSERT INTO exhibitions (user_id, year, title, venue, city, kind) VALUES (?, ?, ?, ?, ?, ?)', [$uid, ...$e]);
    });
    echo "{$s['name']} : $email / $password\n";
}
