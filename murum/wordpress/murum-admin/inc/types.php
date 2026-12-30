<?php
defined( 'ABSPATH' ) || exit;

const MURUM_FICHES = array( 'artiste', 'projet', 'expo360' );

function murum_types() {
	$noms = array(
		'artiste' => array( 'Artistes', 'artiste', 'un artiste', 'dashicons-art', 'Nom de l’artiste ou du collectif' ),
		'projet'  => array( 'Projets In situ', 'projet', 'un projet', 'dashicons-location', 'Titre du projet' ),
		'expo360' => array( 'Expos 360°', 'exposition', 'une exposition', 'dashicons-visibility', 'Titre de l’exposition' ),
		'presse'  => array( 'Presse', 'parution', 'une parution', 'dashicons-megaphone', 'Titre de l’article ou de l’émission' ),
	);
	$pos = 21;
	foreach ( $noms as $type => $n ) {
		$public = 'presse' !== $type;
		register_post_type( $type, array(
			'labels'              => array(
				'name' => $n[0], 'singular_name' => ucfirst( $n[1] ), 'menu_name' => $n[0], 'all_items' => 'Tout voir',
				'add_new' => 'Ajouter', 'add_new_item' => "Ajouter {$n[2]}", 'new_item' => "Ajouter {$n[2]}", 'edit_item' => "Modifier : {$n[1]}",
				'view_item' => 'Voir sur le site', 'search_items' => 'Rechercher', 'not_found' => 'Rien pour le moment.',
				'not_found_in_trash' => 'La corbeille est vide.', 'featured_image' => 'Couverture', 'set_featured_image' => 'Choisir la couverture',
				'remove_featured_image' => 'Retirer la couverture', 'use_featured_image' => 'Utiliser comme couverture',
			),
			'public'              => $public,
			'show_ui'             => true,
			'exclude_from_search' => ! $public,
			'has_archive'         => false,
			'rewrite'             => false, // adresses à la racine, voir plus bas
			'query_var'           => $public ? $type : false,
			'menu_icon'           => $n[3],
			'menu_position'       => $pos++,
			'supports'            => $public ? array( 'title', 'editor', 'thumbnail', 'revisions' ) : array( 'title' ),
			'murum_titre'         => $n[4],
		) );
	}
	register_taxonomy( 'discipline', 'artiste', array(
		'labels'            => array( 'name' => 'Disciplines', 'singular_name' => 'Discipline', 'add_new_item' => 'Ajouter une discipline', 'edit_item' => 'Modifier la discipline', 'search_items' => 'Rechercher', 'all_items' => 'Toutes' ),
		'public'            => false,
		'show_ui'           => true,
		'show_admin_column' => true,
		'hierarchical'      => true,
		'rewrite'           => false,
	) );
}
add_action( 'init', 'murum_types' );

add_filter( 'enter_title_here', function ( $t, $p ) {
	$o = get_post_type_object( $p->post_type );
	return isset( $o->murum_titre ) ? $o->murum_titre : $t;
}, 10, 2 );

/* Adresses à la racine (/nutsy/), comme sur l'ancien site */
add_filter( 'post_type_link', function ( $lien, $p ) {
	if ( ! in_array( $p->post_type, MURUM_FICHES, true ) || ! $p->post_name || ! get_option( 'permalink_structure' ) ) return $lien;
	if ( in_array( $p->post_status, array( 'draft', 'pending', 'auto-draft', 'future' ), true ) ) return $lien;
	return home_url( user_trailingslashit( $p->post_name ) );
}, 10, 2 );

add_filter( 'request', function ( $q ) {
	if ( is_admin() || ! empty( $q['post_type'] ) ) return $q;
	$slug = isset( $q['name'] ) ? $q['name'] : ( isset( $q['pagename'] ) ? $q['pagename'] : '' );
	if ( ! $slug || false !== strpos( $slug, '/' ) || get_page_by_path( $slug ) ) return $q;
	$p = get_posts( array( 'name' => $slug, 'post_type' => MURUM_FICHES, 'post_status' => 'publish', 'numberposts' => 1 ) );
	return $p ? array( 'post_type' => $p[0]->post_type, 'name' => $p[0]->post_name, $p[0]->post_type => $p[0]->post_name ) : $q;
} );

/* Une même adresse ne peut pas servir à deux contenus de types différents */
add_filter( 'wp_unique_post_slug', function ( $slug, $id, $statut, $type, $parent, $origine ) {
	$types = array_merge( MURUM_FICHES, array( 'post', 'page' ) );
	if ( ! in_array( $type, $types, true ) || $parent ) return $slug;
	global $wpdb;
	$in = "'" . implode( "','", array_map( 'esc_sql', $types ) ) . "'";
	$n  = 2;
	$essai = $slug;
	while ( $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_name = %s AND ID != %d AND post_parent = 0 AND post_status != 'trash' AND post_type IN ($in) LIMIT 1", $essai, $id ) ) ) { // phpcs:ignore
		$essai = $origine . '-' . $n++;
	}
	return $essai;
}, 10, 6 );

/* Colonnes des listes */
foreach ( MURUM_FICHES as $t ) {
	add_filter( "manage_{$t}_posts_columns", function ( $c ) use ( $t ) {
		$r = array();
		foreach ( $c as $k => $v ) {
			if ( 'title' === $k ) $r['couverture'] = 'Couverture';
			$r[ $k ] = $v;
			if ( 'title' === $k ) $r['detail'] = 'artiste' === $t ? 'Rôle et ville' : 'Artiste';
		}
		return $r;
	} );
	add_action( "manage_{$t}_posts_custom_column", function ( $c, $id ) use ( $t ) {
		if ( 'couverture' === $c ) echo get_the_post_thumbnail( $id, 'medium' ) ?: '<em>Aucune</em>';
		if ( 'detail' === $c ) {
			echo esc_html( 'artiste' === $t
				? implode( ', ', array_filter( array( murum_meta( $id, 'role' ), murum_meta( $id, 'ville' ) ) ) )
				: implode( ', ', array_map( 'get_the_title', (array) murum_meta( $id, 'artistes', array() ) ) ) );
		}
	}, 10, 2 );
}
add_filter( 'manage_presse_posts_columns', fn( $c ) => array( 'cb' => $c['cb'], 'title' => 'Titre', 'source' => 'Média', 'date' => 'Date' ) );
add_action( 'manage_presse_posts_custom_column', function ( $c, $id ) {
	if ( 'source' === $c ) echo esc_html( murum_meta( $id, 'source' ) );
}, 10, 2 );
add_action( 'pre_get_posts', function ( $q ) {
	if ( is_admin() && $q->is_main_query() && 'artiste' === $q->get( 'post_type' ) && ! $q->get( 'orderby' ) ) {
		$q->set( 'orderby', 'title' );
		$q->set( 'order', 'ASC' );
	}
} );

function murum_meta( $id, $cle, $defaut = '' ) {
	$v = get_post_meta( $id, "_murum_$cle", true );
	return '' === $v || null === $v ? $defaut : $v;
}
