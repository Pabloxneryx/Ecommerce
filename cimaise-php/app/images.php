<?php
declare(strict_types=1);

// Les images vivent hors du dossier public. Leur nom est tiré au hasard et elles ne sont servies que par photo().
function image_file(string $id, string $size): string { return ROOT . '/data/images/' . substr($id, 0, 2) . "/$id-$size.jpg"; }
function cert_file(string $code): string { return ROOT . "/data/certificats/$code.jpg"; }

/**
 * Relit et réécrit entièrement l'image : seuls les pixels passent. Un fichier piégé, des métadonnées
 * ou une position GPS ne survivent pas.
 */
function clean_jpeg(string $tmp, int $max): ?array {
    $i = @getimagesize($tmp);
    if (!$i || $i[2] !== IMAGETYPE_JPEG || $i[0] < 1 || $i[1] < 1 || max($i[0], $i[1]) > $max) return null;
    $g = @imagecreatefromjpeg($tmp);
    if (!$g) return null;
    imageinterlace($g, true);
    ob_start();
    imagejpeg($g, null, 87);
    return ['data' => (string) ob_get_clean(), 'w' => $i[0], 'h' => $i[1]];
}
function store(string $path, string $data): void {
    $d = dirname($path);
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) throw new RuntimeException('Dossier impossible à créer : ' . $d);
    if (file_put_contents("$path.tmp", $data, LOCK_EX) !== strlen($data) || !rename("$path.tmp", $path)) throw new RuntimeException('Écriture impossible. Espace disque plein ?');
}
/** Efface des images : la fiche en base, puis les fichiers. */
function drop_images(string $where, array $p): void {
    $ids = array_column(rows("SELECT i.id FROM images i WHERE $where", $p), 'id');
    foreach (array_chunk($ids, 200) as $lot) {
        run('UPDATE sites SET portrait_id = NULL WHERE portrait_id IN (' . marks($lot) . ')', $lot);
        run('DELETE FROM images WHERE id IN (' . marks($lot) . ')', $lot);
        foreach ($lot as $id) foreach (['l', 'm'] as $s) @unlink(image_file($id, $s));
    }
}
/** Rattache des images déjà envoyées à une œuvre ou à une actualité, dans l'ordre, et supprime celles qui ont été retirées. */
function attach_images(int $uid, string $column, int $parent, array $ids): int {
    $other = $column === 'artwork_id' ? 'post_id' : 'artwork_id';
    $n = 0;
    foreach ($ids as $i => $id) $n += run("UPDATE images SET $column = ?, position = ? WHERE id = ? AND user_id = ? AND $other IS NULL AND ($column IS NULL OR $column = ?) AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.portrait_id = images.id)", [$parent, $i, $id, $uid, $parent])->rowCount();
    return $n;
}
function drop_detached(int $uid, string $column, int $parent, array $keep): void {
    drop_images("i.user_id = ? AND i.$column = ?" . ($keep ? ' AND i.id NOT IN (' . marks($keep) . ')' : ''), [$uid, $parent, ...$keep]);
}

function send_file(string $path, string $type, int $age): never {
    if (!is_file($path)) not_found();
    $tag = '"' . substr(sha($path . filemtime($path) . filesize($path)), 0, 20) . '"';
    header("Content-Type: $type");
    header('Cache-Control: ' . ($age ? "public, max-age=$age" : 'private, no-store'));
    header("ETag: $tag");
    header("Content-Security-Policy: default-src 'none'; sandbox");
    if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $tag) { http_response_code(304); exit; }
    while (ob_get_level()) ob_end_clean();
    header('Content-Length: ' . filesize($path));
    readfile($path);
    exit;
}
/** /i/<id>/m ou /l. Une image retirée par la modération n'est plus montrée qu'à son auteur et à l'équipe. */
function photo(string $id, string $size): never {
    $i = row('SELECT i.user_id, (s.suspended = 1 OR COALESCE(w.blocked, 0) = 1 OR COALESCE(p.blocked, 0) = 1) AS off FROM images i JOIN sites s ON s.user_id = i.user_id LEFT JOIN artworks w ON w.id = i.artwork_id LEFT JOIN posts p ON p.id = i.post_id WHERE i.id = ?', [$id]);
    if (!$i) { if (!pages_ready() || !val('SELECT 1 FROM site_images WHERE id = ?', [$id])) not_found(); send_file(image_file($id, $size), 'image/jpeg', 86400); }
    if ($i['off'] && (int) (user()['id'] ?? 0) !== (int) $i['user_id'] && !can('contenus')) not_found();
    send_file(image_file($id, $size), 'image/jpeg', $i['off'] ? 0 : 86400);
}
/** Réception d'une image préparée par le navigateur (2000 px et 800 px). */
/** Les deux tailles envoyées par le navigateur, contrôlées et réécrites. */
function received(): array {
    $img = [];
    foreach (['large' => 2000, 'medium' => 800] as $k => $max) {
        $f = $_FILES[$k] ?? null;
        if (!$f || is_array($f['error']) || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > 6_000_000 || !is_uploaded_file($f['tmp_name'])) no('Image illisible ou trop lourde.', 400);
        $img[$k] = clean_jpeg($f['tmp_name'], $max) ?? no('Image illisible.', 400);
    }
    $img['bytes'] = strlen($img['large']['data']) + strlen($img['medium']['data']);
    return $img;
}
function keep(array $img): string {
    $id = bin2hex(random_bytes(16));
    store(image_file($id, 'l'), $img['large']['data']);
    store(image_file($id, 'm'), $img['medium']['data']);
    return $id;
}
/** Image d'une page du site, envoyée par l'équipe. */
function upload_site_image(): never {
    $u = user();
    if (!$u || !$u['totp_on'] || !can('pages', $u)) no('Votre session a expiré, ou votre rôle ne permet pas cet envoi.', 403);
    if (method() !== 'POST') not_found();
    if (!allow("envoi:{$u['id']}", 300, 60)) no("Beaucoup d'envois d'un coup. Réessayez dans une heure.", 429);
    $img = received();
    $id = keep($img);
    run('INSERT INTO site_images (id, width, height, bytes) VALUES (?, ?, ?, ?)', [$id, $img['large']['w'], $img['large']['h'], $img['bytes']]);
    json(['id' => $id, 'width' => $img['large']['w'], 'height' => $img['large']['h']]);
}
/** Refus lisible par l'éditeur d'images. */
function no(string $e, int $c): never { http_response_code($c); json(['error' => $e]); }
function upload_image(): never {
    $u = user() ?? no('Votre session a expiré. Reconnectez-vous.', 401);
    if (!own_site((int) $u['id'])) no('Ce compte n\'a pas de site.', 403);
    if (!allow("envoi:{$u['id']}", 300, 60)) no("Beaucoup d'envois d'un coup. Réessayez dans une heure.", 429);
    $img = received();
    // Images envoyées puis abandonnées avant l'enregistrement.
    drop_images('i.user_id = ? AND i.artwork_id IS NULL AND i.post_id IS NULL AND i.created_at < NOW() - INTERVAL 1 DAY AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.portrait_id = i.id)', [$u['id']]);
    $max = (int) setting('max_images');
    if ((int) val('SELECT COUNT(*) FROM images WHERE user_id = ?', [$u['id']]) >= $max) no("Votre espace contient déjà $max images, le maximum.", 409);
    $id = keep($img);
    run('INSERT INTO images (id, user_id, width, height, bytes) VALUES (?, ?, ?, ?, ?)', [$id, $u['id'], $img['large']['w'], $img['large']['h'], $img['bytes']]);
    json(['id' => $id, 'width' => $img['large']['w'], 'height' => $img['large']['h']]);
}
function json(array $d): never { header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($d); exit; }
