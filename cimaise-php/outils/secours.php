<?php
declare(strict_types=1);
// Rend l'accès à une personne de l'équipe qui a perdu son mot de passe et son téléphone.
// Avec SSH : php outils/secours.php adresse@exemple.fr
// Sans SSH : écrivez l'adresse dans data/secours.txt, puis lancez ce fichier une fois par une tâche planifiée OVH.
// Le lien, valable deux heures, est écrit dans data/secours-lien.txt. Effacez les deux fichiers ensuite.
require __DIR__ . '/commun.php';
$file = ROOT . '/data/secours.txt';
$email = mb_strtolower(trim($argv[1] ?? (is_file($file) ? (string) file_get_contents($file) : '')));
$u = row("SELECT id, email FROM users WHERE email = ? AND role <> 'artiste'", [$email]);
if (!$u) exit("Aucune personne de l'équipe avec cette adresse.\n");
run("UPDATE users SET totp_on = 0, totp_secret = '', totp_step = 0, disabled = 0 WHERE id = ?", [$u['id']]);
run('DELETE FROM recovery_codes WHERE user_id = ?', [$u['id']]);
kill_sessions((int) $u['id']);
audit('acces-de-secours', $u['email']);
$link = reset_link((int) $u['id'], 2);
if (is_file($file)) unlink($file);
file_put_contents(ROOT . '/data/secours-lien.txt', "$link\n");
chmod(ROOT . '/data/secours-lien.txt', 0600);
echo isset($argv[1]) ? "$link\n" : "Lien écrit dans data/secours-lien.txt\n"; // Le journal d'OVH ne doit pas contenir le lien.
