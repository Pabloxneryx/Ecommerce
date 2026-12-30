<?php get_header(); ?>
<div class="boite ouverture"><h1>Expositions 360°</h1><p class="chapo">Nées pendant le confinement de 2020 pour garder l’art en partage, ces expositions se visitent toujours, salle par salle, depuis votre écran.</p></div>
<section class="boite" style="padding-bottom:var(--vide)"><?php murum_vues( murum_liste( 'expo360' ) ); ?></section>
<?php get_footer();
