<article class="evenement">
  <p class="ev-date"><?= e(dates_evenement($ev)) ?></p>
  <div>
    <h3><?= e($ev['titre']) ?></h3>
    <p class="ev-infos"><?= e(implode(', ', array_filter([TYPES_EVENEMENT[$ev['type']] ?? '', $ev['horaire'], $ev['lieu']]))) ?></p>
    <?php if ($ev['description']): ?><div class="ev-texte"><?= paragraphes($ev['description']) ?></div><?php endif ?>
    <?php if ($ev['lien']): ?><p><a class="lien-fort" href="<?= e($ev['lien']) ?>"><?= $ev['type'] === 'appel' ? "Lire l'appel et candidater" : 'Informations et réservation' ?></a></p><?php endif ?>
  </div>
</article>
