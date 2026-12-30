<?php
defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', function () {
	add_menu_page( 'muRum', 'muRum', MURUM_CAP, 'murum', 'murum_page_tableau', 'dashicons-layout', 3 );
	add_submenu_page( 'murum', 'muRum', 'Tableau de bord', MURUM_CAP, 'murum', 'murum_page_tableau' );
	add_submenu_page( 'murum', 'Réglages du site', 'Réglages du site', MURUM_CAP, 'murum-reglages', 'murum_page_reglages' );
	add_submenu_page( 'murum', 'Reprise des contenus', 'Reprise des contenus', 'manage_options', 'murum-import', 'murum_page_import' );
} );

function murum_page_tableau() {
	echo '<div class="wrap murum-page"><h1>muRum</h1>';
	if ( ! get_option( 'murum_importe' ) && current_user_can( 'manage_options' ) ) echo '<div class="notice notice-info inline"><p>Première installation : <a href="' . esc_url( admin_url( 'admin.php?page=murum-import' ) ) . '">reprenez les contenus de l’ancien site</a>.</p></div>';
	echo '<table class="widefat striped murum-tableau"><tbody>';
	foreach ( array( 'artiste' => 'Ajouter un artiste', 'projet' => 'Ajouter un projet', 'expo360' => 'Ajouter une exposition', 'presse' => 'Ajouter une parution' ) as $t => $l ) {
		$n = wp_count_posts( $t );
		printf( '<tr><th scope="row"><a href="%s">%s</a></th><td>%d en ligne%s</td><td><a class="button" href="%s">%s</a></td></tr>', esc_url( admin_url( "edit.php?post_type=$t" ) ), esc_html( get_post_type_object( $t )->labels->name ), (int) $n->publish, $n->draft ? ', ' . (int) $n->draft . ' en brouillon' : '', esc_url( admin_url( "post-new.php?post_type=$t" ) ), esc_html( $l ) );
	}
	$m = murum_non_lus();
	printf( '<tr><th scope="row"><a href="%1$s">Messages</a></th><td>%2$s</td><td><a class="button" href="%1$s">Lire les messages</a></td></tr>', esc_url( admin_url( 'edit.php?post_type=murum_message' ) ), $m ? '<strong>' . (int) $m . ' à lire</strong>' : 'Tout est lu' );
	printf( '<tr><th scope="row"><a href="%1$s">Newsletter</a></th><td>%2$d abonnés</td><td><a class="button" href="%1$s">Voir les abonnés</a></td></tr>', esc_url( admin_url( 'edit.php?post_type=murum_abonne' ) ), (int) wp_count_posts( 'murum_abonne' )->private );
	echo '</tbody></table><h2>Modifier le site</h2><p class="murum-liens">';
	foreach ( murum_onglets() as $k => $o ) printf( '<a class="button" href="%s">%s</a> ', esc_url( admin_url( "admin.php?page=murum-reglages&onglet=$k" ) ), esc_html( $o[0] ) );
	echo '<a class="button" href="' . esc_url( home_url( '/' ) ) . '">Voir le site</a></p></div>';
}

add_action( 'admin_notices', function () {
	$e = get_current_screen();
	if ( defined( 'ELEMENTOR_VERSION' ) && current_user_can( 'activate_plugins' ) && $e && false !== strpos( $e->id, 'murum' ) ) echo '<div class="notice notice-warning"><p>Elementor est encore actif. Le thème muRum n’en a pas besoin et ses modèles peuvent prendre la place des nouvelles pages : désactivez Elementor et Elementor Pro une fois la reprise terminée.</p></div>';
} );
