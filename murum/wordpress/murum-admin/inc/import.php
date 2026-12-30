<?php
defined( 'ABSPATH' ) || exit;

/* Reprise de l'ancien site : une étape par requête, relançable sans doublon et sans écraser les fiches déjà reprises */
function murum_donnees() {
	static $d = null;
	if ( null === $d ) $d = json_decode( file_get_contents( MURUM_DIR . 'data/import.json' ), true );
	return $d;
}
function murum_etapes() {
	$e = array();
	foreach ( array( 'artiste', 'projet', 'expo360', 'presse', 'page' ) as $t ) foreach ( murum_donnees()[ $t ] as $i => $x ) $e[] = array( $t, $i, isset( $x['titre'] ) ? $x['titre'] : '' );
	$e[] = array( 'fin', 0, 'Réglages' );
	return $e;
}

/* Image déjà dans la médiathèque, sinon téléchargée */
function murum_media( $url, $titre, $parent = 0 ) {
	global $wpdb;
	$chemin = rawurldecode( preg_replace( '#^.*?/wp-content/uploads/#', '', $url ) );
	foreach ( array_unique( array( $chemin, class_exists( 'Normalizer' ) ? Normalizer::normalize( $chemin, Normalizer::FORM_C ) : $chemin, class_exists( 'Normalizer' ) ? Normalizer::normalize( $chemin, Normalizer::FORM_D ) : $chemin ) ) as $c ) {
		$id = $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM $wpdb->postmeta WHERE meta_key = '_wp_attached_file' AND meta_value = %s LIMIT 1", $c ) );
		if ( $id ) return (int) $id;
	}
	$id = $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM $wpdb->postmeta WHERE meta_key = '_murum_origine' AND meta_value = %s LIMIT 1", $url ) );
	if ( $id ) return (int) $id;
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$tmp = download_url( preg_replace_callback( '/[^\x21-\x7e]+/', fn( $m ) => rawurlencode( $m[0] ), $url ), 60 );
	if ( is_wp_error( $tmp ) ) return $tmp;
	$id = media_handle_sideload( array( 'name' => sanitize_file_name( remove_accents( basename( $chemin ) ) ), 'tmp_name' => $tmp ), $parent, $titre );
	if ( is_wp_error( $id ) ) {
		@unlink( $tmp ); // phpcs:ignore
		return $id;
	}
	update_post_meta( $id, '_murum_origine', $url );
	update_post_meta( $id, '_wp_attachment_image_alt', $titre );
	return $id;
}

function murum_importer( $type, $i ) {
	$x      = 'fin' === $type ? array() : murum_donnees()[ $type ][ $i ];
	$alerte = array();
	if ( 'fin' === $type ) {
		$o = get_option( 'murum', array() );
		foreach ( murum_donnees()['reglages']['images'] as $k => $u ) if ( empty( $o[ $k ] ) ) {
			$id = murum_media( $u, 'muRum' );
			is_wp_error( $id ) ? $alerte[] = $id->get_error_message() : $o[ $k ] = $id;
		}
		if ( empty( $o['mur'] ) ) $o['mur'] = array_map( fn( $s ) => murum_id( $s, 'artiste' ), murum_donnees()['reglages']['mur'] );
		update_option( 'murum', $o );
		foreach ( array( 'boutique', 'mon-compte', 'print' ) as $s ) {
			$p = get_page_by_path( $s );
			if ( $p && 'publish' === $p->post_status ) wp_update_post( array( 'ID' => $p->ID, 'post_status' => 'draft' ) );
		}
		update_option( 'murum_importe', time() );
		return $alerte;
	}
	if ( 'presse' === $type ) {
		if ( get_posts( array( 'post_type' => 'presse', 'meta_key' => '_murum_importe', 'meta_value' => $x['cle'], 'post_status' => 'any', 'numberposts' => 1 ) ) ) return array();
		wp_insert_post( wp_slash( array( 'post_type' => 'presse', 'post_status' => 'publish', 'post_title' => $x['titre'], 'post_date' => $x['date'], 'meta_input' => array( '_murum_source' => $x['source'], '_murum_url' => $x['url'], '_murum_audio' => $x['audio'], '_murum_importe' => $x['cle'] ) ) ) );
		return array();
	}
	$id = murum_id( $x['slug'], 'page' === $type ? array( 'page' ) : array_merge( MURUM_FICHES, array( 'post' ) ) );
	if ( $id && get_post_meta( $id, '_murum_importe', true ) ) return array();
	$post = array( 'post_type' => $type, 'post_status' => 'publish', 'post_title' => $x['titre'], 'post_name' => $x['slug'], 'comment_status' => 'closed', 'ping_status' => 'closed' );
	if ( isset( $x['contenu'] ) ) $post['post_content'] = wp_kses_post( $x['contenu'] );
	if ( isset( $x['date'] ) ) $post['post_date'] = $x['date'];
	if ( $id ) {
		$avant = get_post( $id );
		update_post_meta( $id, '_murum_avant', wp_slash( array( 'type' => $avant->post_type, 'titre' => $avant->post_title, 'contenu' => $avant->post_content, 'date' => $avant->post_date, 'modele' => get_post_meta( $id, '_wp_page_template', true ), 'elementor' => get_post_meta( $id, '_elementor_edit_mode', true ) ) ) );
		delete_post_meta( $id, '_elementor_edit_mode' );
		delete_post_meta( $id, '_wp_page_template' );
		$post['ID'] = $id;
		$post['post_date_gmt'] = isset( $x['date'] ) ? get_gmt_from_date( $x['date'] ) : $avant->post_date_gmt;
		$id = wp_update_post( wp_slash( $post ), true );
	} else {
		$id = wp_insert_post( wp_slash( $post ), true );
	}
	if ( is_wp_error( $id ) ) return array( $id->get_error_message() );
	foreach ( isset( $x['meta'] ) ? $x['meta'] : array() as $k => $v ) update_post_meta( $id, "_murum_$k", wp_slash( $v ) );
	if ( isset( $x['artistes'] ) ) update_post_meta( $id, '_murum_artistes', array_values( array_filter( array_map( fn( $s ) => murum_id( $s, 'artiste' ), $x['artistes'] ) ) ) );
	if ( isset( $x['disciplines'] ) ) {
		$t = array();
		foreach ( $x['disciplines'] as $d ) {
			$r   = term_exists( $d, 'discipline' ) ?: wp_insert_term( $d, 'discipline' );
			$t[] = (int) $r['term_id'];
		}
		wp_set_object_terms( $id, $t, 'discipline' );
	}
	if ( isset( $x['couverture'] ) ) {
		$m = murum_media( $x['couverture'], $x['titre'], $id );
		is_wp_error( $m ) ? $alerte[] = basename( $x['couverture'] ) . ' : ' . $m->get_error_message() : set_post_thumbnail( $id, $m );
	}
	if ( isset( $x['galerie'] ) ) {
		$g = array();
		foreach ( $x['galerie'] as $u ) {
			$m = murum_media( $u, $x['titre'], $id );
			is_wp_error( $m ) ? $alerte[] = basename( $u ) . ' : ' . $m->get_error_message() : $g[] = $m;
		}
		update_post_meta( $id, '_murum_galerie', $g );
	}
	if ( ! $alerte ) update_post_meta( $id, '_murum_importe', 1 );
	return $alerte;
}
function murum_id( $slug, $types ) {
	$p = get_posts( array( 'name' => $slug, 'post_type' => $types, 'post_status' => array( 'publish', 'draft', 'pending', 'private' ), 'numberposts' => 1, 'fields' => 'ids' ) );
	return $p ? (int) $p[0] : 0;
}

add_action( 'wp_ajax_murum_import', function () {
	check_ajax_referer( 'murum_import' );
	if ( ! current_user_can( 'manage_options' ) ) wp_send_json_error( 'Accès refusé.', 403 );
	if ( function_exists( 'set_time_limit' ) ) @set_time_limit( 300 ); // phpcs:ignore
	$e = murum_etapes();
	$n = isset( $_POST['n'] ) ? absint( $_POST['n'] ) : 0;
	if ( ! isset( $e[ $n ] ) ) wp_send_json_error( 'Étape inconnue.' );
	wp_send_json_success( murum_importer( $e[ $n ][0], $e[ $n ][1] ) );
} );

function murum_page_import() {
	$e = murum_etapes();
	echo '<div class="wrap murum-page"><h1>Reprise des contenus</h1><p>Reprend les artistes, projets, expositions 360°, la presse et les pages de l’ancien site. Les articles existants deviennent des fiches et gardent leur adresse. Les images déjà dans la médiathèque sont réutilisées. Les pages Boutique, Print et Mon compte passent en brouillon.</p><p><strong>Faites une sauvegarde du site avant de commencer.</strong> Une fiche déjà reprise n’est pas écrasée si vous relancez l’opération.</p>';
	if ( get_option( 'murum_importe' ) ) echo '<p>Dernière reprise : ' . esc_html( wp_date( 'j F Y à H:i', get_option( 'murum_importe' ) ) ) . '.</p>';
	printf( '<p><button class="button button-primary" id="murum-import" data-etapes="%s">Lancer la reprise</button></p><progress id="murum-barre" max="%d" value="0" hidden></progress><p id="murum-etat" role="status"></p><ul id="murum-alertes"></ul></div>', esc_attr( wp_json_encode( array_column( $e, 2 ) ) ), count( $e ) );
}
