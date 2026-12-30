<?php get_header(); $l = murum_liste( 'artiste' ); $d = get_terms( array( 'taxonomy' => 'discipline', 'hide_empty' => true ) );
$d = is_wp_error( $d ) ? array() : $d;
usort( $d, fn( $a, $b ) => $b->count - $a->count ); ?>
<div class="boite ouverture"><h1>Les artistes</h1><p class="chapo">Ils sont <?php echo count( $l ); ?>, artistes et collectifs, à collaborer avec muRum.</p></div>
<div class="boite filtres" role="group" aria-label="Filtrer par discipline" hidden><button data-d="" aria-pressed="true">Tous</button><?php foreach ( $d as $t ) echo '<button data-d="' . esc_attr( $t->name ) . '" aria-pressed="false">' . esc_html( $t->name ) . '</button>'; ?></div>
<section class="mur artistes" style="padding-bottom:var(--vide)" aria-label="Liste des artistes"><div class="rangs"><?php foreach ( $l as $i => $a ) murum_brique( $a, array( 'vite' => $i < 3 ) ); ?></div></section>
<?php get_footer();
