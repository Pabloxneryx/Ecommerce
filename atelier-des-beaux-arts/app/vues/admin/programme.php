<?php $m = $modif ?? ['id' => 0, 'type' => 'exposition', 'titre' => '', 'debut' => '', 'fin' => '', 'horaire' => '', 'lieu' => '', 'description' => '', 'lien' => '', 'publie' => 1]; ?>
<section class="adm"><?= vue('admin/_onglets', ['onglet' => $onglet, 'avis' => $avis]) ?>
<h2><?= $modif ? "Modifier l'événement" : 'Ajouter un événement' ?></h2>
<form method="post" action="/admin/programme" class="formulaire"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="id" value="<?= (int) $m['id'] ?>">
  <div class="deux">
    <div class="champ"><label for="titre">Titre</label><input id="titre" name="titre" required maxlength="160" value="<?= e($m['titre']) ?>"></div>
    <div class="champ"><label for="type">Type</label><select id="type" name="type"><?php foreach (TYPES_EVENEMENT as $k => $l): ?><option value="<?= $k ?>"<?= $m['type'] === $k ? ' selected' : '' ?>><?= e($l) ?></option><?php endforeach ?></select></div>
    <div class="champ"><label for="debut">Date de début</label><input type="date" id="debut" name="debut" required value="<?= e($m['debut']) ?>"></div>
    <div class="champ"><label for="fin">Date de fin <span class="fac">(facultatif ; date limite pour un appel)</span></label><input type="date" id="fin" name="fin" value="<?= e($m['fin']) ?>"></div>
    <div class="champ"><label for="horaire">Horaire <span class="fac">(facultatif)</span></label><input id="horaire" name="horaire" maxlength="80" placeholder="de 14 h à 18 h" value="<?= e($m['horaire']) ?>"></div>
    <div class="champ"><label for="lieu">Lieu <span class="fac">(facultatif)</span></label><input id="lieu" name="lieu" maxlength="200" value="<?= e($m['lieu']) ?>"></div>
  </div>
  <div class="champ"><label for="description">Description</label><textarea id="description" name="description" rows="5" maxlength="5000"><?= e($m['description']) ?></textarea></div>
  <div class="champ"><label for="lien">Lien d'information ou de réservation <span class="fac">(facultatif)</span></label><input id="lien" name="lien" maxlength="255" value="<?= e($m['lien']) ?>"></div>
  <label class="case"><input type="checkbox" name="publie" value="1"<?= $m['publie'] ? ' checked' : '' ?>><span>Visible sur le site</span></label>
  <button class="bouton" name="action" value="evenement">Enregistrer</button> <?php if ($modif): ?><a href="/admin/programme">Annuler</a><?php endif ?>
</form>
<h2>Événements enregistrés</h2>
<?php if (!$evenements): ?><p class="vide">Aucun événement. Ajoutez le premier avec le formulaire ci-dessus.</p><?php endif ?>
<?php foreach ($evenements as $ev): ?><article class="dossier"><header><h3><?= e($ev['titre']) ?></h3><span class="etat"><?= $ev['publie'] ? 'Visible' : 'Masqué' ?></span></header><p><?= e(dates_evenement($ev)) ?>, <?= e(TYPES_EVENEMENT[$ev['type']] ?? '') ?></p>
<div class="gestes"><a href="/admin/programme?id=<?= (int) $ev['id'] ?>">Modifier</a><details class="danger"><summary>Supprimer</summary><form method="post" action="/admin/programme"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="id" value="<?= (int) $ev['id'] ?>"><button class="petit" name="action" value="supprimer_evenement">Supprimer définitivement</button></form></details></div></article><?php endforeach ?></section>
