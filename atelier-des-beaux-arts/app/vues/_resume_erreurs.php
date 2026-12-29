<?php if ($erreurs): ?>
<div class="erreurs" role="alert" tabindex="-1" data-focus>
  <p><strong><?= isset($erreurs['general']) ? e($erreurs['general']) : 'Il reste des points à corriger :' ?></strong></p>
  <ul><?php foreach ($erreurs as $k => $m) if ($k !== 'general'): ?><li><a href="#<?= e($k) ?>"><?= e($m) ?></a></li><?php endif ?></ul>
</div>
<?php endif ?>
