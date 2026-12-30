<section class="simple">
<?php if ($paye): ?>
  <h1>Bienvenue à l'atelier</h1>
  <p class="chapo">Votre cotisation est réglée et votre adhésion <?= (int) $a['saison'] ?> est active. Nous vous avons envoyé une confirmation par e-mail.</p>
  <?php if ($a['annuaire'] && !$a['publie']): ?><p>Nous relisons votre page d'artiste avant de la mettre en ligne.</p><?php endif ?>
  <p><a class="bouton" href="/actions">Découvrir nos actions</a></p>
<?php elseif ($attente): ?>
  <h1>Nous vérifions votre paiement</h1>
  <p class="chapo" role="status"><?= $patience ? 'HelloAsso nous confirme votre règlement. Cette page se met à jour toute seule.' : "La confirmation prend plus de temps que prévu. Vous recevrez un e-mail dès qu'elle arrive : vous pouvez fermer cette page, et ne payez pas une seconde fois." ?></p>
<?php elseif ($possible): ?>
  <h1>Régler votre cotisation</h1>
  <?php if ($souci): ?><p class="erreurs" role="alert"><?= e($souci) ?></p>
  <?php else: ?><p class="chapo">Votre demande d'adhésion est enregistrée. Il ne reste que le règlement.</p><?php endif ?>
  <p><?= e(FORMULES[$a['formule']]['nom'] ?? 'Cotisation') ?>, année <?= (int) $a['saison'] ?> : <strong><?= euros((int) $a['montant']) ?></strong></p>
  <form method="post" action="/paiement/<?= e($a['cle']) ?>"><button class="bouton">Payer avec HelloAsso</button></form>
  <p class="aide">HelloAsso est gratuit pour l'association. Il vous propose une contribution facultative à son propre fonctionnement, que vous pouvez modifier ou mettre à 0 €.</p>
  <p>Vous préférez un autre moyen de règlement ? <a href="/contact">Écrivez-nous</a>.</p>
<?php else: ?>
  <h1>Votre adhésion</h1>
  <p class="chapo">Cette demande ne peut pas être réglée en ligne. <a href="/contact">Écrivez-nous</a> et nous regarderons ensemble.</p>
<?php endif ?>
</section>
