<?php
$poste = $_SERVER['REQUEST_METHOD'] === 'POST';
$f = $poste ? ligne('formule') : 'actif';
$p = $poste ? ligne('profil') : (is_string($_GET['profil'] ?? null) ? $_GET['profil'] : '');
$coche = fn(string $n) => isset($_POST[$n]) ? ' checked' : '';
$t = fn(string $cle, string $libelle, array $o = []) => vue('_texte', ['cle' => $cle, 'libelle' => $libelle, 'erreurs' => $erreurs] + $o);
$err = fn(string $cle) => vue('_erreur', ['erreurs' => $erreurs, 'cle' => $cle]);
$moyens = REGLEMENTS;
if (!helloasso_actif()) unset($moyens['helloasso']);
$dis = array_filter((array) ($_POST['disciplines'] ?? []), 'is_string');
?>
<section class="tete-page">
  <h1>Adhérer</h1>
  <p class="chapo">L'adhésion est ouverte aux artistes comme aux sympathisants. Quelques minutes suffisent.</p>
</section>

<div class="adhesion">
<aside class="avantages">
  <h2>Ce que l'adhésion vous ouvre</h2>
  <ul>
    <li>Participer aux activités et à la vie de l'association</li>
    <li>Voter à l'assemblée générale, dès 16 ans</li>
    <li>Pour les artistes : une page sur ce site avec une œuvre, une présentation et vos liens</li>
  </ul>
  <p>Les appels à candidatures restent ouverts à tous les artistes. Vous pouvez y répondre sans être membre.</p>
  <p>La cotisation vaut pour l'année civile <?= SAISON ?>. Elle n'est pas remboursable en cas de départ en cours d'année.</p>
</aside>

<form class="formulaire" method="post" action="/adherer" enctype="multipart/form-data">
  <?= vue('_resume_erreurs', ['erreurs' => $erreurs]) ?>

  <fieldset id="profil">
    <legend>Vous êtes</legend>
    <div class="choix deux">
      <label><input type="radio" name="profil" value="artiste" required<?= $p === 'artiste' ? ' checked' : '' ?>><span><strong>Artiste</strong>Toutes disciplines, amateur ou professionnel.</span></label>
      <label><input type="radio" name="profil" value="sympathisant" required<?= $p === 'sympathisant' ? ' checked' : '' ?>><span><strong>Sympathisant</strong>Vous soutenez le projet et participez aux activités.</span></label>
    </div>
    <?= $err('profil') ?>
  </fieldset>

  <fieldset id="formule">
    <legend>Votre cotisation <?= SAISON ?></legend>
    <div class="choix">
      <?php foreach (FORMULES as $k => $x): ?>
      <label><input type="radio" name="formule" value="<?= $k ?>" required<?= $f === $k ? ' checked' : '' ?>><span><strong><?= e($x['nom']) ?></strong><?= e($x['detail']) ?></span><b><?= euros($x['montant']) ?></b></label>
      <?php endforeach ?>
    </div>
    <?= $err('formule') ?>
    <div class="si-bienfaiteur"><?= $t('montant_libre', 'Montant de votre cotisation, en euros', ['type' => 'number', 'requis' => 'oui', 'max' => 8, 'aide' => FORMULES['bienfaiteur']['montant'] . ' € ou plus']) ?></div>
  </fieldset>

  <fieldset>
    <legend>Vos coordonnées</legend>
    <div class="deux">
      <?= $t('prenom', 'Prénom', ['requis' => true, 'auto' => 'given-name', 'max' => 80]) ?>
      <?= $t('nom', 'Nom', ['requis' => true, 'auto' => 'family-name', 'max' => 80]) ?>
      <?= $t('email', 'E-mail', ['requis' => true, 'type' => 'email', 'auto' => 'email', 'max' => 190]) ?>
      <?= $t('telephone', 'Téléphone', ['type' => 'tel', 'auto' => 'tel', 'max' => 40]) ?>
      <?= $t('code_postal', 'Code postal', ['auto' => 'postal-code', 'max' => 12]) ?>
      <?= $t('ville', 'Ville', ['auto' => 'address-level2', 'max' => 100]) ?>
    </div>
    <?= $t('structure', 'Structure que vous représentez', ['auto' => 'organization', 'max' => 160, 'aide' => 'Seulement si une association, une entreprise ou un collectif adhère en son nom.']) ?>
    <label class="case"><input type="checkbox" name="moins_16" value="1"<?= $coche('moins_16') ?>><span>La personne qui adhère a moins de 16 ans</span></label>
    <div class="si-mineur">
      <?= $t('representant', 'Nom du représentant légal', ['requis' => 'oui', 'max' => 160]) ?>
      <label class="case" id="autorisation"><input type="checkbox" name="autorisation" value="1"<?= $coche('autorisation') ?>><span>En tant que représentant légal, j'autorise cette adhésion</span></label>
      <?= $err('autorisation') ?>
    </div>
  </fieldset>

  <fieldset class="si-artiste">
    <legend>Votre travail</legend>
    <?= $t('nom_artiste', "Nom d'artiste", ['aide' => 'Laissez vide pour utiliser votre prénom et votre nom.']) ?>
    <div class="champ" id="disciplines" role="group" aria-labelledby="lib-disciplines">
      <p class="libelle" id="lib-disciplines">Disciplines</p>
      <div class="pastilles"><?php foreach (DISCIPLINES as $d): ?><label><input type="checkbox" name="disciplines[]" value="<?= e($d) ?>"<?= in_array($d, $dis, true) ? ' checked' : '' ?>><span><?= e($d) ?></span></label><?php endforeach ?></div>
      <?= $err('disciplines') ?>
    </div>
    <?= $t('bio', 'Présentation', ['type' => 'zone', 'max' => 1500, 'aide' => 'Votre démarche en quelques phrases, 1 500 caractères au plus.']) ?>
    <div class="deux">
      <?= $t('site', 'Site internet', ['max' => 255, 'auto' => 'url']) ?>
      <?= $t('instagram', 'Compte Instagram', ['max' => 120]) ?>
    </div>
    <div class="champ">
      <label for="image">Une image de votre travail <span class="fac">(facultatif)</span></label>
      <p class="aide" id="aide-image">JPEG, PNG ou WebP, 15 Mo au plus.<?= $erreurs ? ' Si vous aviez choisi une image, sélectionnez-la à nouveau.' : '' ?></p>
      <input type="file" id="image" name="image" accept="image/jpeg,image/png,image/webp" aria-describedby="aide-image">
      <?= $err('image') ?>
    </div>
    <?= $t('image_legende', "Légende de l'image", ['max' => 200, 'aide' => 'Titre, technique, année, crédit photo.']) ?>
    <label class="case pas-mineur"><input type="checkbox" name="annuaire" value="1"<?= $coche('annuaire') ?>><span>J'accepte que mon nom d'artiste, mes disciplines, ma présentation, mes liens et mon image soient publiés sur ce site. Je dispose des droits sur l'image et peux demander le retrait à tout moment.</span></label>
  </fieldset>

  <fieldset id="reglement">
    <legend>Votre règlement</legend>
    <div class="choix"><?php foreach ($moyens as $k => $l): ?><label><input type="radio" name="reglement" value="<?= $k ?>" required<?= ligne('reglement') === $k ? ' checked' : '' ?>><span><strong><?= e($l) ?></strong><?= $k === 'helloasso' ? "Paiement sécurisé, juste après l'envoi du formulaire. HelloAsso propose une contribution facultative, que vous pouvez mettre à 0 €." : '' ?></span></label><?php endforeach ?></div>
    <?= $err('reglement') ?>
    <?= $t('message', 'Un mot pour nous', ['type' => 'zone', 'max' => 2000]) ?>
  </fieldset>

  <label class="case" id="statuts"><input type="checkbox" name="statuts" value="1" required<?= $coche('statuts') ?>><span>Je partage le but de l'association et j'adhère à ses statuts, que je peux <a href="/contact">demander à tout moment</a>.</span></label>
  <?= $err('statuts') ?>
  <div class="piege" aria-hidden="true"><label>Fax <input type="text" name="fax" tabindex="-1" autocomplete="off"></label></div>
  <button class="bouton grand">Envoyer ma demande d'adhésion</button>
  <p class="aide"><?= helloasso_actif() ? '' : "Rien n'est débité maintenant. " ?>Vos données servent à gérer votre adhésion. <a href="/confidentialite">En savoir plus</a></p>
</form>
</div>
