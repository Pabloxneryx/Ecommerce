<?php get_header(); ?>
<div class="boite ouverture"><h1>Un état d’esprit</h1></div>
<section class="encre"><figure><?php echo murum_img( murum_reglage( 'photo' ), 'L’atelier de muRum', '(max-width:860px) 100vw, 50vw', true, 'full' ); // phpcs:ignore ?></figure><div class="texte"><?php echo murum_paragraphes( murum_reglage( 'lieu_texte' ) ); // phpcs:ignore ?></div></section>
<div class="boite section lieux"><?php for ( $n = 1; $n <= 6; $n++ ) if ( murum_reglage( "lieu{$n}_titre" ) ) echo '<section><h2>' . esc_html( murum_reglage( "lieu{$n}_titre" ) ) . '</h2><div>' . murum_paragraphes( murum_reglage( "lieu{$n}_texte" ) ) . murum_puces( $n ) . '</div></section>'; // phpcs:ignore ?></div>
<?php get_footer();
