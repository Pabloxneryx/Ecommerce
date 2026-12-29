<?php
declare(strict_types=1);

function pic(array $i): array { return ['id' => $i['id'], 'src' => "/i/{$i['id']}/m", 'large' => "/i/{$i['id']}/l", 'width' => (int) $i['width'], 'height' => (int) $i['height']]; }
/** Ajoute à chaque ligne ses images, dans l'ordre. */
function with_images(array $list, string $column): array {
    $by = [];
    foreach ($list as &$w) { $w['images'] = []; $by[$w['id']] = &$w; }
    unset($w);
    foreach (array_chunk(array_keys($by), 500) as $ids)
        foreach (rows("SELECT id, width, height, $column AS parent FROM images WHERE $column IN (" . marks($ids) . ') ORDER BY position, created_at', $ids) as $i) $by[$i['parent']]['images'][] = pic($i);
    return $list;
}
const WORK = 'w.id, w.user_id, w.title, w.year, w.technique, w.height, w.width, w.depth, w.series, w.description, w.price_cents, w.status, w.visible, w.blocked, w.video_url, w.title_en, w.technique_en, w.description_en, w.created_at';
const LISTED = WORK . ', s.slug, s.subdomain, s.name AS artist';

function works(int $uid, bool $all = false): array {
    return with_images(rows('SELECT ' . WORK . ' FROM artworks w WHERE w.user_id = ?' . ($all ? '' : ' AND w.visible = 1 AND w.blocked = 0') . ' ORDER BY w.position, w.id', [$uid]), 'artwork_id');
}
function work(int $uid, int $id, bool $all = false): ?array {
    return with_images(rows('SELECT ' . WORK . ' FROM artworks w WHERE w.user_id = ? AND w.id = ?' . ($all ? '' : ' AND w.visible = 1 AND w.blocked = 0'), [$uid, $id]), 'artwork_id')[0] ?? null;
}
function exhibitions(int $uid): array { return rows('SELECT * FROM exhibitions WHERE user_id = ? ORDER BY year DESC, id DESC', [$uid]); }
function portrait(array $site): ?array { $i = $site['portrait_id'] ? row('SELECT id, width, height FROM images WHERE id = ?', [$site['portrait_id']]) : null; return $i ? pic($i) : null; }
function in_lang(array $w, string $lang): array {
    if ($lang === 'en') foreach (['title', 'technique', 'description'] as $k) $w[$k] = $w[$k . '_en'] ?: $w[$k];
    return $w;
}
function posts(int $uid, bool $all = false): array {
    return with_images(rows('SELECT * FROM posts p WHERE p.user_id = ?' . ($all ? '' : ' AND p.visible = 1 AND p.blocked = 0') . ' ORDER BY p.created_at DESC, p.id DESC LIMIT 200', [$uid]), 'post_id');
}

const EVENT = 'SELECT e.*, s.slug, s.subdomain, s.name AS artist, (e.ends < CURDATE()) AS past FROM events e LEFT JOIN sites s ON s.user_id = e.user_id';
function agenda(int $limit = 200): array { return rows(EVENT . ' WHERE e.ends >= CURDATE() AND e.blocked = 0 AND (e.user_id IS NULL OR ' . sql_public() . ") ORDER BY e.starts, e.id LIMIT $limit"); }
function events(int $uid, bool $all = false): array { return rows(EVENT . ' WHERE e.user_id = ?' . ($all ? '' : ' AND e.ends >= CURDATE() AND e.blocked = 0') . ' ORDER BY past, e.starts, e.id', [$uid]); }

function collectives(bool $all = false, string $where = '1 = 1', array $p = []): array {
    return rows('SELECT c.*, (SELECT COUNT(*) FROM collective_works cw JOIN artworks w ON w.id = cw.artwork_id JOIN sites s ON s.user_id = w.user_id WHERE cw.collective_id = c.id AND w.visible = 1 AND w.blocked = 0 AND ' . sql_public() . ") AS works FROM collectives c WHERE $where" . ($all ? '' : ' AND c.published = 1') . ' ORDER BY c.created_at DESC, c.id DESC', $p);
}
function collective_works(int $id): array {
    return with_images(rows('SELECT ' . LISTED . ' FROM collective_works cw JOIN artworks w ON w.id = cw.artwork_id JOIN sites s ON s.user_id = w.user_id WHERE cw.collective_id = ? AND w.visible = 1 AND w.blocked = 0 AND ' . sql_public() . ' ORDER BY cw.position', [$id]), 'artwork_id');
}
function public_works(): array {
    return with_images(rows('SELECT ' . LISTED . ' FROM artworks w JOIN sites s ON s.user_id = w.user_id WHERE w.visible = 1 AND w.blocked = 0 AND ' . sql_public() . ' ORDER BY s.name, w.position, w.id LIMIT 3000'), 'artwork_id');
}

const PER_PAGE = 24;
function like(string $s): string { return '%' . addcslashes($s, '\\%_') . '%'; }
function get(string $k): string { $v = $_GET[$k] ?? ''; return is_string($v) ? trim(mb_substr(mb_scrub($v), 0, 200)) : ''; }
function filters(): array {
    return ['q' => mb_substr(get('q'), 0, 80), 'discipline' => in_array(get('discipline'), DISCIPLINES, true) ? get('discipline') : '', 'dispo' => get('dispo') === '1', 'page' => max(1, min(1000, (int) get('page')))];
}
/** @return array{0: array, 1: bool} */
function explore_works(array $f): array {
    $sql = 'SELECT ' . LISTED . ' FROM artworks w JOIN sites s ON s.user_id = w.user_id WHERE w.visible = 1 AND w.blocked = 0 AND ' . sql_public();
    $p = [];
    if ($f['discipline']) { $sql .= ' AND s.discipline = ?'; $p[] = $f['discipline']; }
    if ($f['dispo']) $sql .= " AND w.status = 'disponible'";
    if ($f['q'] !== '') { $sql .= " AND CONCAT_WS(' ', w.title, w.technique, w.series, s.name) LIKE ?"; $p[] = like($f['q']); }
    $r = rows($sql . ' ORDER BY w.created_at DESC, w.id DESC LIMIT ' . (PER_PAGE + 1) . ' OFFSET ' . ($f['page'] - 1) * PER_PAGE, $p);
    return [with_images(array_slice($r, 0, PER_PAGE), 'artwork_id'), count($r) > PER_PAGE];
}
/** @return array{0: array, 1: bool} */
function explore_artists(array $f, int $size = PER_PAGE): array {
    $sql = 'SELECT s.user_id, s.slug, s.subdomain, s.name, s.discipline, s.city, s.tagline, (SELECT COUNT(*) FROM artworks w WHERE w.user_id = s.user_id AND w.visible = 1 AND w.blocked = 0) AS works,
        (SELECT i.id FROM artworks w JOIN images i ON i.artwork_id = w.id WHERE w.user_id = s.user_id AND w.visible = 1 AND w.blocked = 0 ORDER BY w.position, w.id, i.position LIMIT 1) AS cover FROM sites s WHERE ' . sql_public();
    $p = [];
    if ($f['discipline'] ?? '') { $sql .= ' AND s.discipline = ?'; $p[] = $f['discipline']; }
    if (($f['q'] ?? '') !== '') { $sql .= " AND CONCAT_WS(' ', s.name, s.city, s.tagline) LIKE ?"; $p[] = like($f['q']); }
    $r = rows($sql . ' ORDER BY s.created_at DESC, s.user_id DESC LIMIT ' . ($size + 1) . ' OFFSET ' . (($f['page'] ?? 1) - 1) * $size, $p);
    $list = array_slice($r, 0, $size);
    foreach ($list as &$a) { $i = $a['cover'] ? row('SELECT id, width, height FROM images WHERE id = ?', [$a['cover']]) : null; $a['cover'] = $i ? pic($i) : null; }
    return [$list, count($r) > $size];
}

// Certificats
function read_code(string $s): string { return substr((string) preg_replace('~(.{4})(?=.)~', '$1-', (string) preg_replace('~[^A-Z0-9]~', '', strtoupper($s))), 0, 14); }
function new_cert_code(): string { $c = ''; for ($i = 0; $i < 12; $i++) $c .= ($i && $i % 4 === 0 ? '-' : '') . LETTERS[random_int(0, 31)]; return $c; }

/** Efface un compte et tout ce qui lui appartient : la base, puis les fichiers. */
/** Change l'adresse d'un site, dans une transaction. L'ancienne reste réservée et renvoie vers la nouvelle. */
function change_slug(array $s, string $new): void {
    $uid = $s['user_id'];
    run('INSERT IGNORE INTO old_slugs (slug, user_id) VALUES (?, ?)', [$s['slug'], $uid]);
    run('DELETE FROM old_slugs WHERE slug = ? AND user_id = ?', [$new, $uid]);
    run('UPDATE sites SET slug = ?, subdomain = 0 WHERE user_id = ?', [$new, $uid]);
    audit('adresse-changee', $s['slug'], "Nouvelle adresse : $new");
    if ($s['subdomain']) audit('sous-domaine-a-refaire', $new); // À déclarer de nouveau chez OVH.
}
function delete_account(int $uid): void {
    $images = array_column(rows('SELECT id FROM images WHERE user_id = ?', [$uid]), 'id');
    $certs = array_column(rows('SELECT code FROM certificates WHERE user_id = ?', [$uid]), 'code');
    run('DELETE FROM users WHERE id = ?', [$uid]);
    foreach ($images as $id) foreach (['l', 'm'] as $s) @unlink(image_file($id, $s));
    foreach ($certs as $c) @unlink(cert_file($c));
}
/** Pages vues par jour sur 30 jours, zéros compris. */
function views_by_day(?int $uid = null, int $n = 30): array {
    $p = $uid ? [$uid] : [];
    $got = array_column(rows('SELECT day, SUM(hits) AS n FROM views WHERE day > CURDATE() - INTERVAL ' . $n . ' DAY' . ($uid ? ' AND user_id = ?' : '') . ' GROUP BY day', $p), 'n', 'day');
    $out = [];
    for ($i = $n - 1; $i >= 0; $i--) { $d = date('Y-m-d', strtotime("today -$i days")); $out[$d] = (int) ($got[$d] ?? 0); }
    return $out;
}

/** Export d'un compte : textes en JSON et images, dans une archive (droit à la portabilité). */
function export_account(int $uid): never {
    @set_time_limit(300);
    $s = own_site($uid) ?? not_found();
    $u = row('SELECT email, name, role, created_at FROM users WHERE id = ?', [$uid]);
    $data = ['compte' => $u, 'adhesion' => row('SELECT name, email, paid_until FROM members WHERE user_id = ?', [$uid]), 'site' => array_diff_key($s, ['user_id' => 1, 'active' => 1]), 'oeuvres' => works($uid, true), 'actualites' => posts($uid, true),
        'agenda' => rows('SELECT * FROM events WHERE user_id = ?', [$uid]), 'expositions' => exhibitions($uid), 'messages' => rows('SELECT name, email, body, created_at FROM messages WHERE user_id = ?', [$uid]),
        'certificats' => rows('SELECT * FROM certificates WHERE user_id = ?', [$uid]), 'abonnes' => (int) val('SELECT COUNT(*) FROM followers WHERE user_id = ? AND confirmed = 1', [$uid])];
    $tmp = tempnam(ROOT . '/data/cache', 'export');
    $z = new ZipArchive();
    if ($z->open($tmp, ZipArchive::OVERWRITE) !== true) throw new RuntimeException('Archive impossible à créer.');
    $z->addFromString('donnees.json', (string) json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    foreach (['oeuvres' => 'images', 'actualites' => 'images/actualites'] as $k => $dir) foreach ($data[$k] as $w) foreach ($w['images'] as $n => $i) if (is_file(image_file($i['id'], 'l'))) {
        $name = "$dir/" . slugify($w['title']) . "-{$w['id']}-" . ($n + 1) . '.jpg';
        $z->addFile(image_file($i['id'], 'l'), $name);
        $z->setCompressionName($name, ZipArchive::CM_STORE);
    }
    $z->close();
    header('Content-Type: application/zip');
    header('Content-Disposition: attachment; filename="' . $s['slug'] . '-' . date('Y-m-d') . '.zip"');
    while (ob_get_level()) ob_end_clean();
    header('Content-Length: ' . filesize($tmp));
    header('Cache-Control: private, no-store');
    readfile($tmp);
    unlink($tmp);
    exit;
}
