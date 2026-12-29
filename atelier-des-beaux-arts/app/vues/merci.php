<section class="simple">
  <?= epreuve(random_int(1, 999), 6, 3, false) ?>
  <h1>Merci, votre demande est bien arrivée</h1>
  <?php if ($reglement === 'helloasso' && config('helloasso_adhesion')): ?>
  <p class="chapo">Dernière étape : réglez votre cotisation par carte sur HelloAsso.</p>
  <p><a class="bouton" href="<?= e(config('helloasso_adhesion')) ?>">Régler ma cotisation</a></p>
  <?php elseif ($reglement === 'cheque'): ?>
  <p class="chapo">Envoyez votre chèque à l'ordre de « <?= e(ASSO_NOM) ?> » au <?= e(ASSO_ADRESSE) ?>, <?= e(ASSO_VILLE) ?>.</p>
  <?php elseif ($reglement === 'virement'): ?>
  <p class="chapo">Nous vous envoyons nos coordonnées bancaires par e-mail.</p>
  <?php else: ?>
  <p class="chapo">Nous vous écrivons par e-mail pour convenir du règlement.</p>
  <?php endif ?>
  <p>Votre adhésion prend effet dès réception de la cotisation. Si vous êtes artiste et avez accepté la publication, votre page est mise en ligne ensuite.</p>
  <p><a class="lien-fort" href="/">Revenir à l'accueil</a></p>
</section>
