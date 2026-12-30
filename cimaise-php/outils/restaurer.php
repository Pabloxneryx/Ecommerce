<?php
declare(strict_types=1);
// Remet la base dans l'état d'une sauvegarde : php outils/restaurer.php data/sauvegardes/FICHIER.sql.gz oui
require __DIR__ . '/commun.php';
$f = $argv[1] ?? '';
if (!is_file($f) || ($argv[2] ?? '') !== 'oui') exit("Usage : php outils/restaurer.php FICHIER.sql.gz oui\nTout ce qui a été ajouté depuis cette sauvegarde sera perdu. Une copie de l'état actuel est faite avant.\n");
// Un fichier abîmé ou incomplet ne doit pas vider la base.
$end = ''; $t = gzopen($f, 'rb');
while (($l = gzgets($t)) !== false) $end = $l;
if (trim($end) !== 'SET FOREIGN_KEY_CHECKS = 1;') exit("Ce fichier est incomplet ou n'est pas une sauvegarde du site. Rien n'a changé.\n");
echo 'État actuel gardé dans ', backup(), "\n";
$z = gzopen($f, 'rb');
// On repart d'une base vide : une table ajoutée depuis gênerait la prochaine mise à jour.
db()->exec('SET FOREIGN_KEY_CHECKS = 0');
foreach (rows('SHOW TABLES') as $r) if (preg_match('~^[a-z_]+$~D', $t = (string) reset($r))) db()->exec("DROP TABLE IF EXISTS `$t`");
$sql = ''; $n = 0;
while (($l = gzgets($z)) !== false) {
    if ($sql === '' && (trim($l) === '' || str_starts_with($l, '--'))) continue;
    $sql .= $l;
    // Les retours à la ligne des textes sont échappés : « ; » en fin de ligne termine toujours une requête.
    if (str_ends_with($l, ";\n")) { db()->exec($sql); $sql = ''; $n++; }
}
settings(true);
$n2 = restore_files();
audit('restauration', basename($f));
echo "Restauration terminée, $n requêtes, $n2 fichiers d'images remis. Tout le monde devra se reconnecter.\n";
