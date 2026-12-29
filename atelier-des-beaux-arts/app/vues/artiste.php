<article class="fiche">
  <figure>
    <?php if ($a['image']): ?><img src="/artistes/<?= e($a['slug']) ?>/image" alt="<?= e($a['image_legende'] ?: 'Œuvre de ' . $a['nom_artiste']) ?>"><?php if ($a['image_legende']): ?><figcaption><?= e($a['image_legende']) ?></figcaption><?php endif ?>
    <?php else: ?><span class="initiale" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($a['nom_artiste'], 0, 1))) ?></span><?php endif ?>
  </figure>
  <div class="texte">
    <h1><?= e($a['nom_artiste']) ?></h1>
    <p class="chapo"><?= e($a['disciplines']) ?></p>
    <?= $a['bio'] ? paragraphes($a['bio']) : '' ?>
    <p>
      <?php if ($a['site']): ?><a class="lien-fort" href="<?= e($a['site']) ?>" rel="nofollow">Site de l'artiste</a><br><?php endif ?>
      <?php if ($a['instagram']): ?><a class="lien-fort" href="https://www.instagram.com/<?= e($a['instagram']) ?>/" rel="nofollow">Instagram @<?= e($a['instagram']) ?></a><?php endif ?>
    </p>
    <p><a href="/artistes">Voir tous les artistes</a></p>
  </div>
</article>
