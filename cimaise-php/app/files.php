<?php
declare(strict_types=1);

// Copie des images et des photos de certificats. Une image n'est jamais modifiée sur place : il suffit de suivre les ajouts et les retraits.
const FILE_DIRS = ['images' => '~^[0-9a-f]{2}/[0-9a-f]{32}-[lm]\.jpg$~D', 'certificats' => '~^[A-Z0-9-]{14}\.jpg$~D'];
const LOT = 200_000_000;

/** Fichiers d'un dossier, « images/ab/… » => chemin complet. */
function files_in(string $root): array {
    $out = [];
    foreach (FILE_DIRS as $d => $re) {
        foreach (array_merge(glob("$root/$d/*.jpg") ?: [], glob("$root/$d/*/*.jpg") ?: []) as $f)
            if (preg_match($re, substr($f, strlen("$root/$d/")))) $out[substr($f, strlen("$root/"))] = $f;
    }
    return $out;
}
function mirror_dir(): string { return ROOT . '/data/copie'; }
/** Un lien matériel ne prend aucune place ; à défaut, une vraie copie. */
function same_file(string $from, string $to): void {
    if (!is_dir(dirname($to)) && !mkdir(dirname($to), 0700, true) && !is_dir(dirname($to))) throw new RuntimeException('Dossier impossible à créer : ' . dirname($to));
    if (@link($from, $to)) return;
    if (!@copy($from, "$to.tmp") || filesize("$to.tmp") !== filesize($from) || !rename("$to.tmp", $to)) { @unlink("$to.tmp"); throw new RuntimeException('Copie impossible. Espace disque plein ?'); }
}
/** Chaque jour : copie les nouvelles images, et garde 30 jours celles qui ont disparu. */
function mirror_files(): string {
    @set_time_limit(600);
    $now = files_in(ROOT . '/data'); $kept = files_in(mirror_dir()); $gone = files_in(mirror_dir() . '/disparues');
    $new = 0; $lost = 0;
    foreach ($now as $rel => $f) {
        if (!isset($kept[$rel])) { same_file($f, mirror_dir() . "/$rel"); $new++; }
        if (isset($gone[$rel])) { @unlink($gone[$rel]); unset($gone[$rel]); }
    }
    foreach (array_diff_key($kept, $now) as $rel => $f) {
        $to = mirror_dir() . "/disparues/$rel";
        if (!is_dir(dirname($to))) mkdir(dirname($to), 0700, true);
        if (rename($f, $to)) { touch($to); $lost++; }
    }
    foreach ($gone as $f) if (filemtime($f) < strtotime('-29 days')) @unlink($f);
    set_setting('derniere_copie', date('Y-m-d H:i:s'));
    return "$new nouvelles, $lost disparues";
}
/** Fichiers attendus par la base, absents du dossier, et présents dans la copie. */
function lost_files(): array {
    $copy = files_in(mirror_dir()) + files_in(mirror_dir() . '/disparues');
    $miss = array_diff_key($copy, files_in(ROOT . '/data'));
    if (!$miss) return [];
    $ids = array_flip(array_column(rows('SELECT id FROM images' . (pages_ready() ? ' UNION SELECT id FROM site_images' : '')), 'id'));
    $codes = array_flip(array_column(rows('SELECT code FROM certificates'), 'code'));
    return array_filter($miss, fn($rel) => str_starts_with($rel, 'images/') ? isset($ids[substr(basename($rel), 0, 32)]) : isset($codes[basename($rel, '.jpg')]), ARRAY_FILTER_USE_KEY);
}
function restore_files(): int {
    $n = 0;
    foreach (lost_files() as $rel => $f) { same_file($f, ROOT . "/data/$rel"); $n++; }
    return $n;
}

/** Les images par lots, de la plus ancienne à la plus récente : les premiers lots ne changent presque plus. */
function file_lots(): array {
    $all = [];
    foreach (files_in(ROOT . '/data') as $rel => $f) $all[] = [$rel, $f, (int) filemtime($f), (int) filesize($f)];
    usort($all, fn($a, $b) => [$a[2], $a[0]] <=> [$b[2], $b[0]]);
    $lots = []; $size = LOT;
    foreach ($all as $x) {
        if ($size + $x[3] > LOT || count(end($lots) ?: []) >= 20000) { $lots[] = []; $size = 0; }
        $lots[array_key_last($lots)][] = $x; $size += $x[3];
    }
    return $lots;
}
/** Archive ZIP écrite au fil de l'eau, sans fichier temporaire. Les JPEG n'y gagneraient rien à être compressés. */
function send_zip(string $name, array $files, callable $done): never {
    @set_time_limit(0);
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/zip');
    header("Content-Disposition: attachment; filename=\"$name\"");
    header('Cache-Control: private, no-store');
    ignore_user_abort(true); // Pour s'arrêter proprement, sans noter comme faite une copie interrompue.
    $dir = ''; $at = 0; $n = 0;
    foreach ($files as [$rel, $f, $time]) {
        $data = @file_get_contents($f);
        if ($data === false) continue; // Retirée entre-temps.
        $d = getdate($time); $path = "data/$rel";
        $head = pack('vvvvvVVVvv', 20, 0, 0, $d['hours'] << 11 | $d['minutes'] << 5 | $d['seconds'] >> 1, max(0, $d['year'] - 1980) << 9 | $d['mon'] << 5 | $d['mday'], crc32($data), strlen($data), strlen($data), strlen($path), 0);
        echo "PK\x03\x04", $head, $path, $data;
        $dir .= "PK\x01\x02" . pack('v', 20) . $head . pack('vvvVV', 0, 0, 0, 0, $at) . $path;
        $at += 30 + strlen($path) + strlen($data); $n++;
        flush();
        if (connection_aborted()) exit;
    }
    echo $dir, "PK\x05\x06", pack('vvvvVVv', 0, 0, $n, $n, strlen($dir), $at, 0);
    flush();
    if (!connection_aborted()) $done();
    exit;
}
