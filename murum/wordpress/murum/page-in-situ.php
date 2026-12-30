<?php get_header(); ?>
<div class="boite ouverture"><h1>In situ</h1><p class="chapo">Une démarche artistique pour essaimer l’art sur le territoire.</p></div>
<section class="boite" style="padding-bottom:var(--vide)"><?php murum_vues( murum_liste( 'projet' ) ); ?></section>
<?php murum_maum(); ?>
<section class="section boite manifeste"><h2>Vous disposez d’un lieu pour exposer, ou pour créer&nbsp;?</h2><div class="texte"><p>Entreprise, institution, association ou particulier&nbsp;: nous vous présentons notre démarche et les solutions créatives que nous mettons à votre disposition.</p><a class="bouton" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">Nous contacter</a></div></section>
<?php get_footer();
