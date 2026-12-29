<?php $n = random_int(1, 999); ?>
<section class="ouverture">
  <div class="ouverture-texte">
    <h1>Une association d'artistes, ouverte à tous les regards</h1>
    <p class="chapo">À Montpellier, au cœur du quartier des Beaux-Arts, nous réunissons des artistes de toutes disciplines et faisons connaître leur travail au public.</p>
    <p class="actions-ligne"><a class="bouton" href="/actions">Découvrir nos actions</a> <a class="lien-fort" href="/adherer?profil=artiste">Adhérer en tant qu'artiste</a></p>
  </div>
  <figure class="tirage">
    <div class="tirage-feuille" data-epreuve><?= epreuve($n) ?></div>
    <figcaption><span>Épreuve n° <span data-numero aria-live="polite"><?= $n ?></span>, trois encres</span> <button type="button" class="tirer" data-tirer hidden>Tirer une autre épreuve</button></figcaption>
  </figure>
</section>

<section class="portes">
  <a class="porte rose" href="/adherer?profil=artiste">
    <h2>Vous êtes artiste</h2>
    <p>Rejoignez un collectif, présentez votre travail sur ce site, trouvez un appui pour vos démarches et vos projets.</p>
    <span class="fleche">Adhérer</span>
  </a>
  <a class="porte jaune" href="/association">
    <h2>Vous êtes curieux</h2>
    <p>Venez voir, essayer, rencontrer. Nos actions s'adressent à tous les publics, dès la petite enfance.</p>
    <span class="fleche">Découvrir l'association</span>
  </a>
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
  <div class="bloc-tete"><h2>Des artistes de l'atelier</h2><a class="lien-fort" href="/artistes">Tous les artistes</a></div>
  <div class="galerie"><?php foreach ($artistes as $a) echo vue('_artiste', ['a' => $a]); ?></div>
</section>
<?php endif ?>

<section class="appel bleu">
  <h2>Une adhésion, une voix</h2>
  <p>La cotisation <?= SAISON ?> est de <?= euros(FORMULES['actif']['montant']) ?>, ou <?= euros(FORMULES['reduit']['montant']) ?> en tarif réduit. Quel que soit son montant, chaque membre compte autant à l'assemblée générale.</p>
  <a class="bouton" href="/adherer">Adhérer à l'association</a>
</section>
