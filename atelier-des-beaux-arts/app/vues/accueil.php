<section class="ouverture">
  <div class="ouverture-texte">
    <h1>Une association d'artistes, au cœur de Montpellier</h1>
    <p class="chapo">Nous réunissons des artistes de toutes disciplines et faisons connaître leur travail à tous les publics.</p>
    <p class="actions-ligne"><a class="bouton" href="/actions">Découvrir nos actions</a> <a href="/adherer?profil=artiste">Adhérer en tant qu'artiste</a></p>
  </div>
  <figure><img src="/assets/rodin.jpg" width="1318" height="1900" alt="Tête d'homme en plâtre, les yeux clos, sculptée par Rodin" fetchpriority="high"><figcaption>Auguste Rodin, <i>Pierre de Wissant</i>, plâtre, 1886</figcaption></figure>
</section>

<section class="bloc">
  <div class="bloc-tete"><h2>Au programme</h2><a class="lien-fort" href="/actions#programme">Tout le programme</a></div>
  <?php if ($evenements): ?>
  <div class="evenements"><?php foreach ($evenements as $ev) echo vue('_evenement', ['ev' => $ev]); ?></div>
  <?php else: ?>
  <p class="vide">Le programme <?= SAISON ?> est en préparation. Vous avez une idée, un lieu, une envie d'atelier ? <a href="/contact">Écrivez-nous</a>.</p>
  <?php endif ?>
</section>

<section class="bloc">
  <h2>Ce que nous faisons</h2>
  <ul class="verbes">
    <?php foreach (ACTIONS as $a): ?>
    <li><a href="/actions#<?= slug($a['titre']) ?>"><span class="verbe"><?= e($a['titre']) ?></span><span><?= e($a['resume']) ?></span></a></li>
    <?php endforeach ?>
  </ul>
</section>

<?php if ($artistes): ?>
<section class="bloc">
  <div class="bloc-tete"><h2>Les artistes</h2><a class="lien-fort" href="/artistes">Tous les artistes</a></div>
  <div class="galerie"><?php foreach ($artistes as $a) echo vue('_artiste', ['a' => $a]); ?></div>
</section>
<?php endif ?>

<section class="appel">
  <h2>Une adhésion, une voix</h2>
  <p>La cotisation <?= SAISON ?> est de <?= euros(FORMULES['actif']['montant']) ?>, ou <?= euros(FORMULES['reduit']['montant']) ?> en tarif réduit. Quel que soit son montant, chaque membre compte autant à l'assemblée générale.</p>
  <a class="bouton" href="/adherer">Adhérer à l'association</a>
</section>
