<?php
declare(strict_types=1);

// Toutes les valeurs passent par des requêtes préparées. Rien d'extérieur n'est jamais collé dans du SQL.
function connect(array $c): PDO {
    $found = PHP_VERSION_ID >= 80400 ? \Pdo\Mysql::ATTR_FOUND_ROWS : PDO::MYSQL_ATTR_FOUND_ROWS;
    $multi = PHP_VERSION_ID >= 80400 ? \Pdo\Mysql::ATTR_MULTI_STATEMENTS : PDO::MYSQL_ATTR_MULTI_STATEMENTS;
    $pdo = new PDO("mysql:host={$c['hote']};port=" . (int) ($c['port'] ?? 3306) . ";dbname={$c['nom']};charset=utf8mb4", $c['compte'], $c['secret'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 8, $found => true, $multi => false,
    ]);
    $pdo->exec("SET time_zone = '" . date('P') . "', sql_mode = 'STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION', NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    return $pdo;
}
function db(?PDO $set = null): PDO {
    static $pdo = null;
    if ($set) $pdo = $set;
    return $pdo ??= connect(config('base_de_donnees'));
}
function run(string $sql, array $p = []): PDOStatement {
    $s = db()->prepare($sql);
    foreach (array_values($p) as $i => $v) $s->bindValue($i + 1, is_bool($v) ? (int) $v : $v, is_int($v) || is_bool($v) ? PDO::PARAM_INT : ($v === null ? PDO::PARAM_NULL : PDO::PARAM_STR));
    $s->execute();
    return $s;
}
function rows(string $sql, array $p = []): array { return run($sql, $p)->fetchAll(); }
function row(string $sql, array $p = []): ?array { return run($sql, $p)->fetch() ?: null; }
function val(string $sql, array $p = []): mixed { $v = run($sql, $p)->fetchColumn(); return $v === false ? null : $v; }
function last_id(): int { return (int) db()->lastInsertId(); }
/** « ?, ?, ? » pour une liste de valeurs. */
function marks(array $a): string { return implode(', ', array_fill(0, count($a), '?')); }
function tx(callable $f): mixed {
    db()->beginTransaction();
    try { $r = $f(); db()->commit(); return $r; }
    catch (Throwable $e) { if (db()->inTransaction()) db()->rollBack(); throw $e; }
}
function lock_user(int $id): void { val('SELECT id FROM users WHERE id = ? FOR UPDATE', [$id]); }
/** Nom de la clé unique refusée, ou null si l'erreur est autre. */
function duplicate(Throwable $e): ?string {
    return $e instanceof PDOException && ($e->errorInfo[1] ?? 0) === 1062 && preg_match("~for key '(?:\w+\.)?(\w+)'~", $e->getMessage(), $m) ? $m[1] : null;
}

function schema_version(): int { return (int) val("SELECT value FROM settings WHERE name = 'schema'"); }
function migrations(): array {
    $out = [];
    foreach (glob(__DIR__ . '/migrations/*.sql') as $f) $out[(int) basename($f)] = $f;
    ksort($out);
    return $out;
}
/** Applique les évolutions de la base qui manquent. Renvoie leur nombre. */
function migrate(): int {
    $has = (bool) val("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'settings'");
    $at = $has ? schema_version() : 0;
    $n = 0;
    foreach (migrations() as $v => $f) {
        if ($v <= $at) continue;
        $sql = preg_replace('~^--.*$~m', '', (string) file_get_contents($f));
        foreach (preg_split('~;\s*(?:\n|$)~', $sql) as $q) {
            if (!trim($q)) continue;
            if (preg_match('~^\s*CREATE TABLE~', $q)) $q .= ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
            db()->exec($q);
        }
        run("INSERT INTO settings (name, value) VALUES ('schema', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [(string) $v]);
        $n++;
    }
    return $n;
}

/** Condition SQL : le compte est actif (équipe, ou cotisation à jour délai compris). */
function sql_active(string $uid): string {
    $limit = date('Y-m-d', strtotime('today -' . max(0, (int) setting('delai')) . ' days'));
    return "(EXISTS (SELECT 1 FROM users au WHERE au.id = $uid AND au.disabled = 0) AND (EXISTS (SELECT 1 FROM users ru WHERE ru.id = $uid AND ru.role <> 'artiste') OR EXISTS (SELECT 1 FROM members am WHERE am.user_id = $uid AND am.paid_until >= '$limit')))";
}
/** Condition SQL : le site est visible du public. */
function sql_public(string $s = 's'): string { return "($s.published = 1 AND $s.suspended = 0 AND " . sql_active("$s.user_id") . ')'; }
