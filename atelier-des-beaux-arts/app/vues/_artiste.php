<a class="carte-artiste" href="/artistes/<?= e($a['slug']) ?>">
  <div class="cadre"><?php if ($a['image']): ?><img src="/artistes/<?= e($a['slug']) ?>/image" alt="<?= e($a['image_legende'] ?: 'Œuvre de ' . $a['nom_artiste']) ?>" loading="lazy"><?php else: ?><span class="initiale" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($a['nom_artiste'], 0, 1))) ?></span><?php endif ?></div>
  <h3><?= e($a['nom_artiste']) ?></h3>
  <p><?= e($a['disciplines']) ?></p>
</a>
