<?php
defined( 'ABSPATH' ) || exit;

/* Messages du formulaire de contact et abonnés : visibles seulement dans l'administration */
add_action( 'init', function () {
	$droits = array( 'create_posts' => 'do_not_allow' );
	foreach ( array( 'edit_post', 'read_post', 'delete_post' ) as $c ) $droits[ $c ] = $c;
	foreach ( array( 'edit_posts', 'edit_others_posts', 'publish_posts', 'read_private_posts', 'delete_posts', 'delete_others_posts', 'delete_private_posts', 'delete_published_posts', 'edit_private_posts', 'edit_published_posts' ) as $c ) $droits[ $c ] = MURUM_CAP;
	$types = array( 'murum_message' => array( 'Messages', 'Message', 'dashicons-email', 25 ), 'murum_abonne' => array( 'Newsletter', 'Abonné', 'dashicons-groups', 26 ) );
	foreach ( $types as $t => $n ) register_post_type( $t, array(
		'labels'          => array( 'name' => $n[0], 'singular_name' => $n[1], 'edit_item' => $n[1], 'all_items' => 'Tout voir', 'search_items' => 'Rechercher', 'not_found' => 'Rien pour le moment.', 'not_found_in_trash' => 'La corbeille est vide.' ),
		'public'          => false,
		'show_ui'         => true,
		'menu_icon'       => $n[2],
		'menu_position'   => $n[3],
		'supports'        => array( '' ),
		'capability_type' => 'post',
		'capabilities'    => $droits,
		'map_meta_cap'    => true,
	) );
} );

add_filter( 'manage_murum_message_posts_columns', fn( $c ) => array( 'cb' => $c['cb'], 'title' => 'De', 'extrait' => 'Message', 'date' => 'Reçu' ) );
add_action( 'manage_murum_message_posts_custom_column', function ( $c, $id ) {
	if ( 'extrait' === $c ) echo ( murum_meta( $id, 'lu' ) ? '' : '<strong>Nouveau</strong> ' ) . esc_html( wp_trim_words( get_post_field( 'post_content', $id ), 18 ) );
}, 10, 2 );
add_filter( 'manage_murum_abonne_posts_columns', fn( $c ) => array( 'cb' => $c['cb'], 'title' => 'E-mail', 'date' => 'Inscription' ) );
add_filter( 'post_row_actions', function ( $a, $p ) {
	if ( 'murum_abonne' === $p->post_type ) unset( $a['edit'] );
	if ( in_array( $p->post_type, array( 'murum_message', 'murum_abonne' ), true ) ) unset( $a['inline hide-if-no-js'] );
	if ( 'murum_message' === $p->post_type && isset( $a['edit'] ) ) $a['edit'] = '<a href="' . esc_url( get_edit_post_link( $p ) ) . '">Lire</a>';
	return $a;
}, 10, 2 );

add_action( 'add_meta_boxes_murum_message', function () {
	remove_meta_box( 'submitdiv', 'murum_message', 'side' );
	remove_meta_box( 'slugdiv', 'murum_message', 'normal' );
	add_meta_box( 'murum-lecture', 'Message', function ( $p ) {
		$mail = murum_meta( $p->ID, 'email' );
		$tel  = murum_meta( $p->ID, 'tel' );
		echo '<p><strong>' . esc_html( $p->post_title ) . '</strong>, ' . esc_html( get_the_date( 'j F Y à H:i', $p ) ) . '<br><a href="mailto:' . esc_attr( $mail ) . '">' . esc_html( $mail ) . '</a>' . ( $tel ? '<br>' . esc_html( $tel ) : '' ) . '</p>';
		echo '<div class="murum-corps">' . nl2br( esc_html( $p->post_content ) ) . '</div>';
		echo '<p><a class="button button-primary" href="mailto:' . esc_attr( $mail ) . '?subject=' . rawurlencode( 'Votre message à muRum' ) . '">Répondre par e-mail</a> <a class="submitdelete deletion" href="' . esc_url( get_delete_post_link( $p->ID ) ) . '">Mettre à la corbeille</a></p>';
	}, 'murum_message', 'normal', 'high' );
} );

add_action( 'admin_menu', function () { // lu dès l'ouverture, avant le calcul de la pastille
	$id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0; // phpcs:ignore
	if ( 'post.php' === $GLOBALS['pagenow'] && $id && 'murum_message' === get_post_type( $id ) && current_user_can( 'edit_post', $id ) ) update_post_meta( $id, '_murum_lu', 1 );
}, 1 );

function murum_non_lus() {
	$q = new WP_Query( array( 'post_type' => 'murum_message', 'post_status' => 'private', 'posts_per_page' => 1, 'fields' => 'ids', 'meta_query' => array( array( 'key' => '_murum_lu', 'compare' => 'NOT EXISTS' ) ) ) );
	return (int) $q->found_posts;
}
add_action( 'admin_menu', function () {
	global $menu;
	if ( ! current_user_can( MURUM_CAP ) ) return;
	$n = murum_non_lus();
	if ( $n ) foreach ( $menu as $i => $m ) if ( 'edit.php?post_type=murum_message' === $m[2] ) $menu[ $i ][0] .= " <span class='awaiting-mod'><span>$n</span></span>"; // phpcs:ignore
}, 99 );

/* Réception des formulaires publics */
function murum_retour( $etat, $ancre ) {
	$r = wp_get_referer() ?: home_url( '/contact/' );
	wp_safe_redirect( add_query_arg( 'murum', $etat, remove_query_arg( 'murum', $r ) ) . "#$ancre", 303 );
	exit;
}
function murum_trop( $quoi ) { // 5 envois par heure et par visiteur
	$cle = 'murum_' . $quoi . '_' . substr( wp_hash( isset( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : '' ), 0, 20 ); // phpcs:ignore
	$n   = (int) get_transient( $cle );
	set_transient( $cle, $n + 1, HOUR_IN_SECONDS );
	return $n >= 5;
}
function murum_recevoir_contact() {
	$p     = wp_unslash( $_POST ); // phpcs:ignore -- formulaire public, nettoyé ci-dessous
	$texte = fn( $k ) => isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? $p[ $k ] : '';
	if ( '' !== $texte( 'site_web' ) ) murum_retour( 'envoye', 'formulaire' ); // piège à robots
	$nom   = mb_substr( sanitize_text_field( $texte( 'nom' ) ), 0, 120 );
	$mail  = sanitize_email( $texte( 'email' ) );
	$tel   = mb_substr( sanitize_text_field( $texte( 'tel' ) ), 0, 40 );
	$corps = mb_substr( sanitize_textarea_field( $texte( 'message' ) ), 0, 6000 );
	if ( ! $nom || ! is_email( $mail ) || ! $corps ) murum_retour( 'incomplet', 'formulaire' );
	if ( murum_trop( 'contact' ) ) murum_retour( 'trop', 'formulaire' );
	$id = wp_insert_post( wp_slash( array( 'post_type' => 'murum_message', 'post_status' => 'private', 'post_title' => $nom, 'post_content' => $corps, 'meta_input' => array( '_murum_email' => $mail, '_murum_tel' => $tel ) ) ) );
	if ( ! $id ) murum_retour( 'erreur', 'formulaire' );
	wp_mail( murum_reglage( 'email' ), "[muRum] Message de $nom", "$corps\n\n$nom\n$mail\n$tel\n\n" . admin_url( "post.php?post=$id&action=edit" ), array( "Reply-To: $mail" ) );
	murum_retour( 'envoye', 'formulaire' );
}
add_action( 'admin_post_nopriv_murum_contact', 'murum_recevoir_contact' );
add_action( 'admin_post_murum_contact', 'murum_recevoir_contact' );

function murum_recevoir_abonne() {
	$mail = isset( $_POST['email'] ) && is_string( $_POST['email'] ) ? strtolower( sanitize_email( wp_unslash( $_POST['email'] ) ) ) : ''; // phpcs:ignore
	if ( ! empty( $_POST['site_web'] ) ) murum_retour( 'abonne', 'newsletter' ); // phpcs:ignore
	if ( ! is_email( $mail ) ) murum_retour( 'email', 'newsletter' );
	if ( murum_trop( 'abonne' ) ) murum_retour( 'trop-abonne', 'newsletter' );
	if ( ! get_posts( array( 'post_type' => 'murum_abonne', 'title' => $mail, 'post_status' => 'private', 'numberposts' => 1 ) ) ) wp_insert_post( wp_slash( array( 'post_type' => 'murum_abonne', 'post_status' => 'private', 'post_title' => $mail ) ) );
	murum_retour( 'abonne', 'newsletter' );
}
add_action( 'admin_post_nopriv_murum_abonne', 'murum_recevoir_abonne' );
add_action( 'admin_post_murum_abonne', 'murum_recevoir_abonne' );

/* Export des abonnés */
add_action( 'manage_posts_extra_tablenav', function ( $ou ) {
	if ( 'top' === $ou && 'murum_abonne' === get_current_screen()->post_type ) echo '<a class="button" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=murum_export' ), 'murum_export' ) ) . '">Exporter en CSV</a>';
} );
add_action( 'admin_post_murum_export', function () {
	if ( ! current_user_can( MURUM_CAP ) ) wp_die( 'Accès refusé.', 403 );
	check_admin_referer( 'murum_export' );
	nocache_headers();
	header( 'Content-Type: text/csv; charset=utf-8' );
	header( 'Content-Disposition: attachment; filename=abonnes-murum.csv' );
	echo "email;inscription\n";
	foreach ( get_posts( array( 'post_type' => 'murum_abonne', 'post_status' => 'private', 'numberposts' => -1 ) ) as $a ) {
		echo ( preg_match( '/^[=+\-@]/', $a->post_title ) ? "'" : '' ) . str_replace( array( ';', '"', "\n" ), '', $a->post_title ) . ';' . get_the_date( 'Y-m-d', $a ) . "\n"; // phpcs:ignore
	}
	exit;
} );
