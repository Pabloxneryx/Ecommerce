<a class="carte-artiste" href="/artistes/<?= e($a['slug']) ?>">
  <div class="cadre"><?php if ($a['image']): ?><img src="/artistes/<?= e($a['slug']) ?>/image" alt="<?= e($a['image_legende'] ?: 'Œuvre de ' . $a['nom_artiste']) ?>" loading="lazy"><?php else: ?><?= epreuve(crc32($a['slug']) % 9999 + 1, 4, 4, false) ?><?php endif ?></div>
  <h3><?= e($a['nom_artiste']) ?></h3>
  <p><?= e($a['disciplines']) ?></p>
</a>
