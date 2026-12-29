<section class="tete-page">
  <h1>Les artistes de l'atelier</h1>
  <?= epreuve(212, 9, 2, false, 'frise') ?>
</section>
<section class="bloc">
  <?php if ($artistes): ?>
  <div class="galerie"><?php foreach ($artistes as $a) echo vue('_artiste', ['a' => $a]); ?></div>
  <?php else: ?>
  <div class="vide">
    <p>Cette page présentera les artistes membres, avec leur travail et leurs liens. Elle se remplit au fil des adhésions <?= SAISON ?>.</p>
    <p><a class="bouton" href="/adherer?profil=artiste">Présenter mon travail</a></p>
  </div>
  <?php endif ?>
</section>
<?php if ($artistes): ?>
<section class="appel rose">
  <h2>Votre travail ici</h2>
  <p>Chaque artiste membre peut avoir sa page : une œuvre, une présentation, des liens.</p>
  <a class="bouton" href="/adherer?profil=artiste">Adhérer en tant qu'artiste</a>
</section>
<?php endif ?>
