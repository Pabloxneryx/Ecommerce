<?php get_header(); the_post();
$id    = get_the_ID();
$liens = array_filter( array( 'Instagram' => murum_meta( $id, 'instagram' ), 'Facebook' => murum_meta( $id, 'facebook' ), 'Site internet' => murum_meta( $id, 'site' ) ) );
$lies  = array_filter( murum_liste( array( 'projet', 'expo360' ) ), fn( $p ) => in_array( $id, array_map( 'intval', (array) murum_meta( $p->ID, 'artistes', array() ) ), true ) );
$texte = trim( get_the_content() ); ?>
<div class="boite ouverture"><h1><?php the_title(); ?></h1><p class="sous"><span><?php echo esc_html( murum_meta( $id, 'role' ) ); ?></span><span><?php echo esc_html( murum_meta( $id, 'ville' ) ); ?></span></p></div>
<?php murum_couverture( 'Œuvre de ' . get_the_title() ); ?>
<?php if ( $texte || $liens || $lies ) : ?>
<div class="boite section fiche"><aside>
<?php if ( $liens ) { echo '<ul>'; foreach ( $liens as $t => $u ) echo '<li><a href="' . esc_url( $u ) . '">' . esc_html( $t ) . '</a></li>'; echo '</ul>'; } ?>
<?php if ( $lies ) { echo '<div><h2 style="font-size:1.35rem;margin-bottom:.6em">Avec muRum</h2><ul>'; foreach ( $lies as $p ) echo '<li><a href="' . esc_url( get_permalink( $p ) ) . '">' . esc_html( get_the_title( $p ) ) . '</a><br>' . esc_html( 'expo360' === $p->post_type ? 'Exposition 360°' : murum_meta( $p->ID, 'genre' ) ) . '</li>'; echo '</ul></div>'; } ?>
</aside><div class="texte"><?php the_content(); ?></div></div>
<?php else : ?><div style="height:var(--joint)"></div><?php endif; ?>
<?php murum_planche(); murum_suite(); get_footer();
