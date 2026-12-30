<?php get_header(); ?>
<div class="boite ouverture"><h1>Presse</h1><p class="chapo">Les articles et les émissions de radio consacrés à muRum.</p></div>
<ul class="boite presse" style="padding-bottom:var(--vide)">
<?php foreach ( murum_liste( 'presse' ) as $p ) :
	$u = murum_meta( $p->ID, 'url' ); $s = murum_meta( $p->ID, 'audio' ); $t = esc_html( get_the_title( $p ) ); ?>
<li><time datetime="<?php echo esc_attr( get_the_date( 'Y-m-d', $p ) ); ?>"><?php echo esc_html( get_the_date( 'j F Y', $p ) ); ?></time><span class="src"><?php echo esc_html( murum_meta( $p->ID, 'source' ) ); ?></span><div class="quoi"><?php echo $u ? '<a href="' . esc_url( $u ) . '">' . $t . '</a>' : $t; // phpcs:ignore ?><?php if ( $s ) echo '<audio controls preload="none" src="' . esc_url( $s ) . '"></audio>'; ?></div></li>
<?php endforeach; ?>
</ul>
<?php get_footer();
