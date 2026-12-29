<?php $sujet = ligne('sujet') ?: (($_GET['sujet'] ?? '') === 'projet' ? SUJETS[1] : ''); ?>
<section class="tete-page">
  <h1>Contact</h1>
  <p class="chapo">Une question, un projet, une envie de participer ? Nous vous répondons par e-mail.</p>
</section>
<div class="adhesion">
<aside class="avantages">
  <h2>Nous trouver</h2>
  <p><?= e(ASSO_NOM) ?><br><?= e(ASSO_ADRESSE) ?><br><?= e(ASSO_VILLE) ?></p>
  <p><a class="lien-fort" href="https://www.openstreetmap.org/search?query=<?= rawurlencode(ASSO_ADRESSE . ', Montpellier') ?>">Voir sur la carte</a></p>
  <p><a href="mailto:<?= e(config('email_association')) ?>"><?= e(config('email_association')) ?></a></p>
  <p>Écrivez-nous avant de passer, pour être sûr de trouver quelqu'un.</p>
</aside>
<?php if ($envoye): ?>
<div class="formulaire" role="status"><h2>Message envoyé</h2><p class="chapo">Merci. Nous vous répondrons par e-mail.</p></div>
<?php else: ?>
<form class="formulaire" method="post" action="/contact">
  <?= vue('_resume_erreurs', ['erreurs' => $erreurs]) ?>
  <div class="deux">
    <?= vue('_texte', ['cle' => 'nom', 'libelle' => 'Votre nom', 'requis' => true, 'auto' => 'name', 'erreurs' => $erreurs]) ?>
    <?= vue('_texte', ['cle' => 'email', 'libelle' => 'Votre e-mail', 'requis' => true, 'type' => 'email', 'auto' => 'email', 'max' => 190, 'erreurs' => $erreurs]) ?>
  </div>
  <div class="champ"><label for="sujet">Sujet</label>
    <select id="sujet" name="sujet" required><option value="">Choisir</option><?php foreach (SUJETS as $s): ?><option value="<?= e($s) ?>"<?= $s === $sujet ? ' selected' : '' ?>><?= e($s) ?></option><?php endforeach ?></select>
    <?= vue('_erreur', ['erreurs' => $erreurs, 'cle' => 'sujet']) ?></div>
  <?= vue('_texte', ['cle' => 'message', 'libelle' => 'Votre message', 'requis' => true, 'type' => 'zone', 'max' => 5000, 'erreurs' => $erreurs]) ?>
  <div class="piege" aria-hidden="true"><label>Fax <input type="text" name="fax" tabindex="-1" autocomplete="off"></label></div>
  <button class="bouton grand">Envoyer le message</button>
  <p class="aide">Vos données servent uniquement à vous répondre. <a href="/confidentialite">En savoir plus</a></p>
</form>
<?php endif ?>
</div>
