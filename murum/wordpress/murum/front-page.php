<?php get_header(); $mur = murum_mur(); ?>
<section class="mur facade"><div class="rangs">
<div class="enseigne"><h1><?php echo esc_html( murum_reglage( 'titre' ) ); ?></h1><p><?php echo esc_html( murum_reglage( 'intro' ) ); ?></p></div>
<?php foreach ( $mur as $i => $b ) murum_brique( $b[0], array( 'demi' => $b[1], 'i' => count( $mur ) - $i, 'vite' => $i < 4, 'cartel' => false, 'sizes' => '(max-width:860px) 50vw, 25vw' ) ); ?>
</div></section>
<section class="section boite manifeste"><h2><?php echo esc_html( murum_reglage( 'mot_titre' ) ); ?></h2>
<div class="texte"><?php echo murum_paragraphes( murum_reglage( 'mot_texte' ) ); // phpcs:ignore ?><a class="bouton" href="<?php echo esc_url( home_url( '/quest-ce-que-cest-murum/' ) ); ?>">Découvrir le lieu</a></div></section>
<section class="encre"><figure><?php echo murum_img( murum_reglage( 'photo' ), 'L’atelier de muRum', '(max-width:860px) 100vw, 50vw', false, 'full' ); // phpcs:ignore ?></figure>
<div><h2><?php echo esc_html( murum_reglage( 'prod_titre' ) ); ?></h2><p><?php echo esc_html( murum_reglage( 'prod_texte' ) ); ?></p>
<div class="listes"><?php foreach ( array( 2, 3 ) as $n ) echo '<div><h3>' . esc_html( murum_reglage( "lieu{$n}_titre" ) ) . '</h3>' . murum_puces( $n ) . '</div>'; // phpcs:ignore ?></div>
<a class="bouton" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">Nous contacter</a></div></section>
<section class="section boite"><div class="titre"><h2>Les expositions à visiter en 360°</h2><a class="bouton clair" href="<?php echo esc_url( home_url( '/expositions-virtuelles/' ) ); ?>">Voir toutes les expositions</a></div><?php murum_vues( murum_liste( 'expo360', 2 ) ); ?></section>
<?php murum_maum(); ?>
<section class="section boite"><div class="titre"><h2>In situ, l’art essaime sur le territoire</h2><a class="bouton clair" href="<?php echo esc_url( home_url( '/in-situ/' ) ); ?>">Voir tous les projets</a></div><?php murum_vues( murum_liste( 'projet', 2 ) ); ?></section>
<?php get_footer();
