<section class="tete-page">
  <h1>Montrer, transmettre, accompagner, relier</h1>
  <?= epreuve(7, 9, 2, false, 'frise') ?>
</section>

<?php foreach (ACTIONS as $a): ?>
<section class="action" id="<?= slug($a['titre']) ?>">
  <div class="action-image <?= $a['couleur'] ?>"><?= epreuve($a['graine'], 4, 3, false) ?></div>
  <div>
    <h2><?= e($a['titre']) ?></h2>
    <p><?= e($a['texte']) ?></p>
    <ul><?php foreach ($a['points'] as $p): ?><li><?= e($p) ?></li><?php endforeach ?></ul>
  </div>
</section>
<?php endforeach ?>

<section class="bloc" id="programme">
  <h2>Le programme</h2>
  <?php if ($evenements): ?>
  <div class="evenements"><?php foreach ($evenements as $ev) echo vue('_evenement', ['ev' => $ev]); ?></div>
  <?php else: ?>
  <p class="vide">Le programme <?= SAISON ?> est en préparation. Les expositions, ateliers et appels à candidatures seront annoncés ici.</p>
  <?php endif ?>
</section>

<?php if ($passes): ?>
<section class="bloc">
  <h2>Déjà passé</h2>
  <ul class="passes"><?php foreach ($passes as $ev): ?><li><span><?= e(dates_evenement($ev)) ?></span> <strong><?= e($ev['titre']) ?></strong> <span><?= e(implode(', ', array_filter([TYPES_EVENEMENT[$ev['type']] ?? '', $ev['lieu']]))) ?></span></li><?php endforeach ?></ul>
</section>
<?php endif ?>

<section class="appel jaune">
  <h2>Un projet à monter ensemble ?</h2>
  <p>École, structure sociale, établissement de santé, collectivité, lieu d'exposition : parlons-en.</p>
  <a class="bouton" href="/contact?sujet=projet">Proposer un projet</a>
</section>
