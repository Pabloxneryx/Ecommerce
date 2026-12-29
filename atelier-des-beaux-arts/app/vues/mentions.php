<section class="simple">
  <h1>Mentions légales</h1>
  <h2>Éditeur</h2>
  <p><?= e(ASSO_NOM) ?>, association régie par la loi du 1er juillet 1901<?= ASSO_RNA ? ', RNA ' . e(ASSO_RNA) : '' ?><br><?= e(ASSO_ADRESSE) ?>, <?= e(ASSO_VILLE) ?><br><a href="mailto:<?= e(config('email_association')) ?>"><?= e(config('email_association')) ?></a></p>
  <?php if (ASSO_DIRECTION): ?><p>Responsable de la publication : <?= e(ASSO_DIRECTION) ?></p><?php endif ?>
  <h2>Hébergeur</h2>
  <p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France<br>Téléphone : 1007</p>
  <h2>Droits</h2>
  <p>Les œuvres présentées appartiennent à leurs auteurs. Leur reproduction demande leur accord.</p>
  <p>Image d'accueil : Auguste Rodin, tête monumentale de Pierre de Wissant, plâtre, The Cleveland Museum of Art, domaine public (CC0). Polices Cormorant Garamond et Hanken Grotesk, sous licence libre.</p>
</section>
