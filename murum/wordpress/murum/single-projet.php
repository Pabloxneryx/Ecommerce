<?php get_header(); the_post();
$id = get_the_ID(); $v = murum_video( murum_meta( $id, 'video' ) ); $n = murum_noms( $id, true ); ?>
<div class="boite ouverture"><h1><?php the_title(); ?></h1><p class="sous"><span><?php echo esc_html( murum_meta( $id, 'genre' ) ); ?></span><?php if ( $n ) echo "<span>$n</span>"; // phpcs:ignore ?></p></div>
<?php $v ? murum_lecteur( $v, 'Vidéo : ' . get_the_title(), 'Lire la vidéo' ) : murum_couverture(); ?>
<div class="boite section fiche"><aside><dl><?php foreach ( (array) murum_meta( $id, 'infos', array() ) as $l ) echo '<dt>' . esc_html( $l[0] ) . '</dt><dd>' . make_clickable( esc_html( $l[1] ) ) . '</dd>'; // phpcs:ignore ?></dl></aside><div class="texte"><?php the_content(); ?></div></div>
<?php murum_planche(); murum_suite(); get_footer();
