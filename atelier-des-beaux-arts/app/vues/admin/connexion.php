<section class="simple etroit"><h1>Administration</h1>
<?php if (!empty($erreur)): ?><p class="erreurs" role="alert"><?= e($erreur) ?></p><?php endif ?>
<?php if (empty($ferme)): ?><form method="post" action="/admin"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="action" value="connexion">
<div class="champ"><label for="mdp">Mot de passe</label><input type="password" id="mdp" name="mot_de_passe" required autocomplete="current-password"></div><button class="bouton">Se connecter</button></form><?php endif ?></section>
