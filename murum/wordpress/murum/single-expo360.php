<?php get_header(); the_post();
$id = get_the_ID(); $n = murum_noms( $id, true ); $v = murum_meta( $id, 'visite' ); ?>
<div class="boite ouverture"><h1><?php the_title(); ?></h1><p class="sous"><?php if ( $n ) echo "<span>$n</span>"; // phpcs:ignore ?><span><?php echo esc_html( implode( ', ', array_filter( array( 'Exposition virtuelle 360°', murum_meta( $id, 'date' ) ) ) ) ); ?></span></p></div>
<?php $v ? murum_lecteur( $v, 'Visite 360° : ' . get_the_title(), 'Entrer dans l’exposition' ) : murum_couverture(); ?>
<div class="boite section fiche"><aside><?php if ( $n ) echo "<p>L’artiste&nbsp;: $n</p>"; // phpcs:ignore ?></aside><div class="texte"><?php the_content(); ?></div></div>
<?php murum_suite(); get_footer();
