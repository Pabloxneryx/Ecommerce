<?php
defined( 'ABSPATH' ) || exit;

/* Sans l'extension, le site public affiche un message au lieu d'une erreur */
if ( ! function_exists( 'murum_reglage' ) ) {
	add_action( 'admin_notices', function () {
		echo '<div class="notice notice-error"><p>Le thème muRum a besoin de l’extension « muRum Administration ». <a href="' . esc_url( admin_url( 'plugins.php' ) ) . '">Activez-la</a>.</p></div>';
	} );
	add_action( 'template_redirect', function () {
		wp_die( 'Le site est en cours d’installation.', 'muRum', array( 'response' => 503 ) );
	} );
	return;
}

add_action( 'after_setup_theme', function () {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'html5', array( 'script', 'style', 'gallery', 'caption' ) );
	register_nav_menus( array( 'principal' => 'Menu principal' ) );
} );
add_action( 'wp_enqueue_scripts', function () {
	$v = wp_get_theme()->get( 'Version' );
	wp_enqueue_style( 'murum', get_theme_file_uri( 'assets/site.css' ), array(), $v );
	wp_enqueue_script( 'murum', get_theme_file_uri( 'assets/site.js' ), array(), $v, array( 'strategy' => 'defer', 'in_footer' => true ) );
} );

/* Référencement : seulement si Yoast n'est pas là pour s'en charger */
function murum_description() {
	if ( is_front_page() ) return murum_reglage( 'intro' );
	if ( is_singular() ) {
		$p = get_queried_object();
		$t = wp_strip_all_tags( $p->post_content );
		if ( ! $t && 'artiste' === $p->post_type ) $t = $p->post_title . ', ' . murum_meta( $p->ID, 'role' ) . ', ' . murum_meta( $p->ID, 'ville' ) . '. Découvrez ses œuvres sur le site de muRum, ateliers d’artistes à Montpellier.';
		return wp_trim_words( $t, 26 );
	}
	return '';
}
add_action( 'wp_head', function () {
	echo '<link rel="preload" href="' . esc_url( get_theme_file_uri( 'assets/fonts/anybody-latin-standard-normal.woff2' ) ) . '" as="font" type="font/woff2" crossorigin>' . "\n";
	echo '<script>document.documentElement.classList.add("js")</script>' . "\n";
	if ( ! has_site_icon() ) echo '<link rel="icon" href="' . esc_url( get_theme_file_uri( 'assets/icone.png' ) ) . '">' . "\n";
	if ( defined( 'WPSEO_VERSION' ) ) return;
	$d = murum_description();
	$i = is_singular() && has_post_thumbnail() ? get_the_post_thumbnail_url( null, 'large' ) : wp_get_attachment_image_url( murum_reglage( 'photo' ), 'large' );
	if ( $d ) printf( '<meta name="description" content="%1$s"><meta property="og:description" content="%1$s">' . "\n", esc_attr( $d ) );
	if ( $i ) printf( '<meta property="og:image" content="%s"><meta name="twitter:card" content="summary_large_image">' . "\n", esc_url( $i ) );
	printf( '<meta property="og:title" content="%s"><meta property="og:site_name" content="muRum"><meta property="og:locale" content="fr_FR">' . "\n", esc_attr( wp_get_document_title() ) );
	if ( is_front_page() ) echo '<script type="application/ld+json">' . wp_json_encode( array(
		'@context' => 'https://schema.org', '@type' => 'LocalBusiness', 'name' => 'muRum', 'url' => home_url( '/' ), 'image' => $i ?: null,
		'telephone' => murum_reglage( 'tel' ), 'email' => murum_reglage( 'email' ),
		'address' => array( '@type' => 'PostalAddress', 'streetAddress' => murum_reglage( 'rue' ), 'postalCode' => murum_reglage( 'cp' ), 'addressLocality' => murum_reglage( 'ville' ), 'addressCountry' => 'FR' ),
		'sameAs' => array_values( array_filter( array_map( 'murum_reglage', array( 'instagram', 'facebook', 'youtube', 'linkedin' ) ) ) ),
	), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG ) . "</script>\n"; // phpcs:ignore
} );

/* Anciennes adresses */
add_action( 'template_redirect', function () {
	if ( ! is_404() ) return;
	$chemin = trim( (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH ), '/' ); // phpcs:ignore
	$vers   = array( 'boutique' => '/contact/', 'print' => '/les-artistes/', 'mon-compte' => '/' );
	$cible  = 0 === strpos( $chemin, 'category/' ) ? '/les-artistes/' : ( isset( $vers[ $chemin ] ) ? $vers[ $chemin ] : '' );
	if ( $cible ) {
		wp_safe_redirect( home_url( $cible ), 301 );
		exit;
	}
} );

/* Outils de gabarit */
function murum_liste( $type, $n = -1, $plus = array() ) {
	return get_posts( array_merge( array( 'post_type' => $type, 'numberposts' => $n ), 'artiste' === $type ? array( 'orderby' => 'title', 'order' => 'ASC' ) : array(), $plus ) );
}
function murum_img( $id, $alt = '', $sizes = '(max-width:860px) 100vw, 33vw', $vite = false, $taille = 'large' ) {
	return $id ? wp_get_attachment_image( $id, $taille, false, array_merge( array( 'alt' => $alt, 'sizes' => $sizes, 'decoding' => 'async' ), $vite ? array( 'loading' => 'eager', 'fetchpriority' => 'high' ) : array( 'loading' => 'lazy' ) ) ) : '';
}
function murum_paragraphes( $t ) {
	return wpautop( esc_html( $t ) );
}
function murum_tel( $t ) {
	$n = preg_replace( '/[^\d+]/', '', $t );
	return 'tel:' . preg_replace( '/^0/', '+33', $n );
}
function murum_noms( $id, $liens = false ) {
	$r = array();
	foreach ( (array) murum_meta( $id, 'artistes', array() ) as $a ) {
		if ( 'publish' !== get_post_status( $a ) ) continue;
		$n   = esc_html( get_the_title( $a ) );
		$r[] = $liens ? '<a href="' . esc_url( get_permalink( $a ) ) . '">' . $n . '</a>' : $n;
	}
	$f = array_pop( $r );
	return $r ? implode( ', ', $r ) . ' et ' . $f : (string) $f;
}
function murum_brique( $a, $o = array() ) {
	$o  = array_merge( array( 'demi' => false, 'i' => null, 'vite' => false, 'cartel' => true, 'sizes' => '(max-width:860px) 100vw, 34vw' ), $o );
	$dt = wp_get_object_terms( $a->ID, 'discipline', array( 'fields' => 'names' ) );
	$n  = get_the_title( $a );
	printf( '<a class="brique%s" href="%s" data-d="%s"%s>%s%s</a>', $o['demi'] ? ' demi' : '', esc_url( get_permalink( $a ) ), esc_attr( is_wp_error( $dt ) ? '' : implode( '|', $dt ) ), null === $o['i'] ? '' : ' style="--i:' . (int) $o['i'] . '"',
		murum_img( get_post_thumbnail_id( $a ), $o['cartel'] ? '' : $n, $o['sizes'], $o['vite'] ),
		$o['cartel'] ? '<span class="cartel">' . esc_html( $n ) . '<small>' . esc_html( murum_meta( $a->ID, 'role' ) ) . '</small></span>' : '' ); // phpcs:ignore
}
function murum_vue( $p ) {
	$sous = 'projet' === $p->post_type ? array( esc_html( murum_meta( $p->ID, 'genre' ) ), murum_noms( $p->ID ), esc_html( murum_meta( $p->ID, 'annee' ) ) ) : array( murum_noms( $p->ID ), esc_html( murum_meta( $p->ID, 'date' ) ) );
	printf( '<a class="vue" href="%s"><div class="cadre">%s</div><h3>%s</h3><p>%s</p></a>', esc_url( get_permalink( $p ) ), murum_img( get_post_thumbnail_id( $p ), '', '(max-width:860px) 100vw, 50vw' ), esc_html( get_the_title( $p ) ), implode( ', ', array_filter( $sous ) ) ); // phpcs:ignore
}
function murum_vues( $l ) {
	if ( ! $l ) return print '<p class="vide">Rien pour le moment.</p>';
	echo '<div class="vues' . ( 1 === count( $l ) % 2 && count( $l ) >= 5 ? ' sept' : '' ) . '">';
	array_map( 'murum_vue', $l );
	echo '</div>';
}
function murum_lecteur( $src, $titre, $bouton ) {
	printf( '<div class="lecteur">%s<button class="bouton" data-src="%s" data-titre="%s">%s</button></div>', murum_img( get_post_thumbnail_id(), '', '100vw', true, 'full' ), esc_url( $src ), esc_attr( $titre ), esc_html( $bouton ) ); // phpcs:ignore
}
function murum_video( $u ) {
	if ( preg_match( '#vimeo\.com/(?:video/)?(\d+)#', $u, $m ) ) return "https://player.vimeo.com/video/{$m[1]}?autoplay=1&dnt=1";
	if ( preg_match( '#(?:youtu\.be/|youtube\.com/(?:watch\?v=|embed/|shorts/))([\w-]{11})#', $u, $m ) ) return "https://www.youtube-nocookie.com/embed/{$m[1]}?autoplay=1";
	return '';
}
function murum_couverture( $alt = '' ) {
	if ( has_post_thumbnail() ) echo '<div class="pleine">' . murum_img( get_post_thumbnail_id(), $alt, '100vw', true, 'full' ) . '</div>'; // phpcs:ignore
}
function murum_planche() {
	$l = array_values( array_filter( (array) murum_meta( get_the_ID(), 'galerie', array() ), 'wp_attachment_is_image' ) );
	if ( ! $l ) return;
	echo '<section class="boite" style="padding-bottom:var(--vide)" aria-label="Galerie"><div class="planche">';
	foreach ( $l as $i => $id ) {
		$alt = get_post_meta( $id, '_wp_attachment_image_alt', true ) ?: get_the_title() . ', image ' . ( $i + 1 );
		printf( '<button data-grand="%s" aria-label="Agrandir l’image %d sur %d">%s</button>', esc_url( wp_get_attachment_image_url( $id, '2048x2048' ) ?: wp_get_attachment_url( $id ) ), $i + 1, count( $l ), murum_img( $id, $alt, '(max-width:860px) 50vw, 33vw' ) ); // phpcs:ignore
	}
	echo '</div></section>';
}
function murum_suite() {
	$l = murum_liste( get_post_type(), -1, array( 'fields' => 'ids' ) );
	$i = array_search( get_the_ID(), $l, true );
	if ( false === $i || count( $l ) < 3 ) return;
	$a = $l[ ( $i + count( $l ) - 1 ) % count( $l ) ];
	$b = $l[ ( $i + 1 ) % count( $l ) ];
	printf( '<nav class="boite" aria-label="Fiches voisines"><div class="suite"><a href="%s">← %s</a><a href="%s">%s →</a></div></nav>', esc_url( get_permalink( $a ) ), esc_html( get_the_title( $a ) ), esc_url( get_permalink( $b ) ), esc_html( get_the_title( $b ) ) );
}
function murum_maum() {
	if ( ! murum_reglage( 'maum_titre' ) ) return;
	printf( '<section class="maum">%s<div><h2>%s</h2><p>%s</p>%s</div></section>', murum_img( murum_reglage( 'maum_photo' ), '', '100vw', false, 'full' ), esc_html( murum_reglage( 'maum_titre' ) ), esc_html( murum_reglage( 'maum_texte' ) ), murum_reglage( 'maum_url' ) ? '<a class="bouton" href="' . esc_url( murum_reglage( 'maum_url' ) ) . '">Découvrir le projet</a>' : '' ); // phpcs:ignore
}
function murum_puces( $n ) {
	return '<ul>' . implode( '', array_map( fn( $x ) => '<li>' . esc_html( $x ) . '</li>', (array) murum_reglage( "lieu{$n}_liste" ) ) ) . '</ul>';
}
/* Briques de l'accueil : choix faits dans les réglages, complétés par les autres artistes */
function murum_mur() {
	$choix = (array) murum_reglage( 'mur' );
	$tous  = array();
	foreach ( murum_liste( 'artiste', -1, array( 'meta_key' => '_thumbnail_id' ) ) as $a ) $tous[ $a->ID ] = $a;
	$reste = array_diff_key( $tous, array_flip( array_filter( $choix ) ) );
	$r     = array();
	foreach ( MURUM_MUR as $i => $demi ) {
		$id = isset( $choix[ $i ] ) ? (int) $choix[ $i ] : 0;
		$a  = isset( $tous[ $id ] ) ? $tous[ $id ] : array_shift( $reste );
		if ( $a ) $r[] = array( $a, $demi );
	}
	return $r;
}
function murum_menu() {
	if ( has_nav_menu( 'principal' ) ) return wp_nav_menu( array( 'theme_location' => 'principal', 'container' => false, 'depth' => 1, 'items_wrap' => '<ul>%3$s</ul>' ) );
	$types = array( 'les-artistes' => 'artiste', 'in-situ' => 'projet', 'expositions-virtuelles' => 'expo360' );
	echo '<ul>';
	foreach ( array( 'quest-ce-que-cest-murum' => 'Le lieu', 'les-artistes' => 'Artistes', 'in-situ' => 'In situ', 'expositions-virtuelles' => 'Expos 360°', 'contact' => 'Contact' ) as $s => $t ) {
		printf( '<li><a href="%s"%s>%s</a></li>', esc_url( home_url( "/$s/" ) ), is_page( $s ) || ( isset( $types[ $s ] ) && is_singular( $types[ $s ] ) ) ? ' aria-current="page"' : '', esc_html( $t ) );
	}
	echo '</ul>';
}
function murum_avis( $textes ) {
	$e = isset( $_GET['murum'] ) ? sanitize_key( $_GET['murum'] ) : ''; // phpcs:ignore
	if ( isset( $textes[ $e ] ) ) echo '<p class="avis" role="status">' . esc_html( $textes[ $e ] ) . '</p>';
}
