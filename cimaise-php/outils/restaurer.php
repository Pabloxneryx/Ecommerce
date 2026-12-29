<?php
declare(strict_types=1);
// Remet la base dans l'état d'une sauvegarde : php outils/restaurer.php data/sauvegardes/FICHIER.sql.gz oui
require __DIR__ . '/commun.php';
$f = $argv[1] ?? '';
if (!is_file($f) || ($argv[2] ?? '') !== 'oui') exit("Usage : php outils/restaurer.php FICHIER.sql.gz oui\nTout ce qui a été ajouté depuis cette sauvegarde sera perdu. Une copie de l'état actuel est faite avant.\n");
echo 'État actuel gardé dans ', backup(), "\n";
$z = gzopen($f, 'rb');
$sql = ''; $n = 0;
while (($l = gzgets($z)) !== false) {
    if ($sql === '' && (trim($l) === '' || str_starts_with($l, '--'))) continue;
    $sql .= $l;
    // Les retours à la ligne des textes sont échappés : « ; » en fin de ligne termine toujours une requête.
    if (str_ends_with($l, ";\n")) { db()->exec($sql); $sql = ''; $n++; }
}
audit('restauration', basename($f));
echo "Restauration terminée, $n requêtes. Tout le monde devra se reconnecter.\n";
