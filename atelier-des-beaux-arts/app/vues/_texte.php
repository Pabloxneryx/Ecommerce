<?php $requis ??= false; $type ??= 'text'; $aide ??= ''; $auto ??= ''; $max ??= 120; $ko = !empty($erreurs[$cle]); ?>
<div class="champ">
  <label for="<?= $cle ?>"><?= e($libelle) ?><?= $requis ? '' : ' <span class="fac">(facultatif)</span>' ?></label>
  <?php if ($aide): ?><p class="aide" id="aide-<?= $cle ?>"><?= e($aide) ?></p><?php endif ?>
  <?php $att = 'id="' . $cle . '" name="' . $cle . '" maxlength="' . $max . '"' . ($requis === true ? ' required' : '') . ($auto ? ' autocomplete="' . $auto . '"' : '') . ($ko ? ' aria-invalid="true"' : '') . (($aide || $ko) ? ' aria-describedby="' . trim(($aide ? "aide-$cle " : '') . ($ko ? "err-$cle" : '')) . '"' : ''); ?>
  <?php if ($type === 'zone'): ?><textarea rows="6" <?= $att ?>><?= e(champ($cle, $max)) ?></textarea>
  <?php else: ?><input type="<?= $type ?>" <?= $att ?> value="<?= e(ligne($cle, $max)) ?>"><?php endif ?>
  <?= vue('_erreur', ['erreurs' => $erreurs, 'cle' => $cle]) ?>
</div>
