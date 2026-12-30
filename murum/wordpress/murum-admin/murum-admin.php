<?php
/**
 * Plugin Name: muRum Administration
 * Description: Artistes, projets, expositions 360°, presse, messages, newsletter et réglages du site muRum.
 * Version: 1.0.0
 * Requires at least: 6.4
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 * Text Domain: murum
 */
defined( 'ABSPATH' ) || exit;

define( 'MURUM_VERSION', '1.0.0' );
define( 'MURUM_DIR', plugin_dir_path( __FILE__ ) );
define( 'MURUM_URL', plugin_dir_url( __FILE__ ) );
define( 'MURUM_CAP', 'edit_others_posts' ); // éditeurs et administrateurs

foreach ( array( 'types', 'champs', 'reglages', 'messages', 'import', 'tableau' ) as $f ) {
	require MURUM_DIR . "inc/$f.php";
}

register_activation_hook( __FILE__, function () {
	murum_types();
	foreach ( array( 'Street art', 'Arts plastiques', 'Illustration', 'Sculpture', 'Musique', 'Scène' ) as $i => $d ) {
		if ( ! term_exists( $d, 'discipline' ) ) {
			$t = wp_insert_term( $d, 'discipline' );
			if ( ! is_wp_error( $t ) ) update_term_meta( $t['term_id'], 'ordre', $i );
		}
	}
	flush_rewrite_rules();
} );
register_deactivation_hook( __FILE__, 'flush_rewrite_rules' );

add_action( 'admin_enqueue_scripts', function () {
	$e = get_current_screen();
	if ( ! $e || ( ! in_array( $e->post_type, array( 'artiste', 'projet', 'expo360', 'presse', 'murum_message', 'murum_abonne' ), true ) && false === strpos( $e->id, 'murum' ) ) ) return;
	wp_enqueue_media();
	wp_enqueue_style( 'murum-admin', MURUM_URL . 'assets/admin.css', array(), MURUM_VERSION );
	wp_enqueue_script( 'murum-admin', MURUM_URL . 'assets/admin.js', array( 'jquery', 'jquery-ui-sortable' ), MURUM_VERSION, true );
	wp_localize_script( 'murum-admin', 'MURUM', array( 'ajax' => admin_url( 'admin-ajax.php' ), 'nonce' => wp_create_nonce( 'murum_import' ) ) );
} );
