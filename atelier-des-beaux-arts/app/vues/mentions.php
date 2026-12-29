<section class="simple">
  <h1>Mentions légales</h1>
  <h2>Éditeur</h2>
  <p><?= e(ASSO_NOM) ?>, association régie par la loi du 1er juillet 1901<?= ASSO_RNA ? ', RNA ' . e(ASSO_RNA) : '' ?><br><?= e(ASSO_ADRESSE) ?>, <?= e(ASSO_VILLE) ?><br><a href="mailto:<?= e(config('email_association')) ?>"><?= e(config('email_association')) ?></a></p>
  <?php if (ASSO_DIRECTION): ?><p>Responsable de la publication : <?= e(ASSO_DIRECTION) ?></p><?php endif ?>
  <h2>Hébergeur</h2>
  <p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France<br>Téléphone : 1007</p>
  <h2>Droits</h2>
  <p>Les œuvres présentées appartiennent à leurs auteurs. Leur reproduction demande leur accord. Les compositions en trois encres sont générées par le site.</p>
  <p>Polices Syne et Atkinson Hyperlegible, sous licence libre.</p>
</section>
