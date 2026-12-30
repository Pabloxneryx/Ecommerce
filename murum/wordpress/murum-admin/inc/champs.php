<?php
defined( 'ABSPATH' ) || exit;

/* Définition des formulaires : clé => [type, libellé, aide] */
function murum_champs( $type ) {
	$c = array(
		'artiste' => array(
			'role'      => array( 'texte', 'Rôle', 'Par exemple : Plasticienne, Street-Art, Illustrateur.' ),
			'ville'     => array( 'texte', 'Ville', 'Par exemple : Montpellier (34).' ),
			'instagram' => array( 'url', 'Instagram', '' ),
			'facebook'  => array( 'url', 'Facebook', '' ),
			'site'      => array( 'url', 'Site internet', '' ),
			'galerie'   => array( 'galerie', 'Galerie', 'Glissez les images pour changer leur ordre.' ),
		),
		'projet'  => array(
			'genre'    => array( 'texte', 'Type de projet', 'Par exemple : Exposition, Installation, Performance.' ),
			'annee'    => array( 'texte', 'Année', '' ),
			'artistes' => array( 'relation', 'Artistes', '' ),
			'infos'    => array( 'paires', 'Informations pratiques', 'Vernissage, dates, lieu, équipe…' ),
			'video'    => array( 'url', 'Vidéo', 'Adresse Vimeo ou YouTube. Elle remplace la couverture en haut de la page.' ),
			'galerie'  => array( 'galerie', 'Galerie', 'Glissez les images pour changer leur ordre.' ),
		),
		'expo360' => array(
			'date'     => array( 'texte', 'Date affichée', 'Par exemple : 28 mai 2020.' ),
			'artistes' => array( 'relation', 'Artistes', '' ),
			'visite'   => array( 'url', 'Adresse de la visite 360°', 'Le lien iPanorama, par exemple https://www.yocom.fr/ipanorama/virtualtour/9' ),
		),
		'presse'  => array(
			'source' => array( 'texte', 'Média', 'Par exemple : Midi Libre.' ),
			'url'    => array( 'url', 'Lien vers l’article', '' ),
			'audio'  => array( 'audio', 'Émission de radio (MP3)', '' ),
		),
	);
	return isset( $c[ $type ] ) ? $c[ $type ] : array();
}

function murum_champ( $nom, $def, $v ) {
	list( $type, $label, $aide ) = $def;
	$id = 'murum-' . sanitize_html_class( str_replace( array( '[', ']' ), '-', $nom ) );
	echo '<div class="murum-champ murum-' . esc_attr( $type ) . '">';
	$groupe = in_array( $type, array( 'galerie', 'relation', 'paires', 'image' ), true );
	echo $groupe ? '<p class="murum-label">' . esc_html( $label ) . '</p>' : '<label class="murum-label" for="' . esc_attr( $id ) . '">' . esc_html( $label ) . '</label>';
	echo '<div>';
	switch ( $type ) {
		case 'texte': case 'url': case 'email':
			printf( '<input type="%s" id="%s" name="%s" value="%s" class="large-text">', 'texte' === $type ? 'text' : esc_attr( $type ), esc_attr( $id ), esc_attr( $nom ), esc_attr( $v ) );
			break;
		case 'zone': case 'lignes':
			printf( '<textarea id="%s" name="%s" rows="%d" class="large-text">%s</textarea>', esc_attr( $id ), esc_attr( $nom ), 'lignes' === $type ? 9 : 4, esc_textarea( is_array( $v ) ? implode( "\n", $v ) : $v ) );
			break;
		case 'audio':
			printf( '<input type="url" id="%s" name="%s" value="%s" class="large-text"> <button type="button" class="button murum-choisir-audio">Choisir un fichier</button>', esc_attr( $id ), esc_attr( $nom ), esc_attr( $v ) );
			break;
		case 'image':
			printf( '<div class="murum-apercu">%s</div><input type="hidden" name="%s" value="%s"><button type="button" class="button murum-choisir-image" aria-label="%s">Choisir une image</button>', $v ? wp_get_attachment_image( $v, 'medium' ) : '', esc_attr( $nom ), esc_attr( $v ), esc_attr( "$label : choisir une image" ) );
			break;
		case 'galerie':
			echo '<ul class="murum-vignettes">';
			foreach ( array_filter( (array) $v ) as $i ) {
				printf( '<li data-id="%d">%s<button type="button" class="murum-oter" aria-label="Retirer cette image">×</button></li>', (int) $i, wp_get_attachment_image( $i, 'thumbnail' ) );
			}
			printf( '</ul><input type="hidden" name="%s" value="%s"><button type="button" class="button murum-ajouter-images">Ajouter des images</button>', esc_attr( $nom ), esc_attr( implode( ',', array_filter( (array) $v ) ) ) );
			break;
		case 'relation':
			$tous = get_posts( array( 'post_type' => 'artiste', 'numberposts' => -1, 'orderby' => 'title', 'order' => 'ASC', 'post_status' => array( 'publish', 'draft' ) ) );
			echo '<div class="murum-cases">';
			foreach ( $tous as $a ) printf( '<label><input type="checkbox" name="%s[]" value="%d"%s> %s</label>', esc_attr( $nom ), $a->ID, checked( in_array( $a->ID, (array) $v ), true, false ), esc_html( $a->post_title ) );
			echo $tous ? '</div>' : 'Ajoutez d’abord un artiste.</div>';
			break;
		case 'paires':
			echo '<div class="murum-lignes">';
			foreach ( array_merge( (array) ( $v ?: array() ), array( array( '', '' ) ) ) as $l ) {
				printf( '<div class="murum-ligne"><input type="text" name="%1$s[l][]" value="%2$s" placeholder="Intitulé" aria-label="Intitulé"><input type="text" name="%1$s[v][]" value="%3$s" placeholder="Contenu" aria-label="Contenu"><button type="button" class="button-link murum-oter-ligne">Retirer</button></div>', esc_attr( $nom ), esc_attr( $l[0] ), esc_attr( $l[1] ) );
			}
			echo '</div><button type="button" class="button murum-ajouter-ligne">Ajouter une ligne</button>';
			break;
	}
	if ( $aide ) echo '<p class="description">' . esc_html( $aide ) . '</p>';
	echo '</div></div>';
}

function murum_nettoyer( $type, $v ) {
	switch ( $type ) {
		case 'url': case 'audio': return esc_url_raw( trim( (string) $v ) );
		case 'email':    return sanitize_email( (string) $v );
		case 'zone':     return sanitize_textarea_field( (string) $v );
		case 'lignes':   return array_values( array_filter( array_map( 'sanitize_text_field', preg_split( '/\R/', (string) $v ) ), 'strlen' ) );
		case 'image':    return absint( $v );
		case 'galerie':  return array_values( array_filter( array_map( 'absint', explode( ',', (string) $v ) ) ) );
		case 'relation': return array_values( array_filter( array_map( 'absint', (array) $v ) ) );
		case 'paires':
			$r = array();
			foreach ( (array) ( isset( $v['l'] ) ? $v['l'] : array() ) as $i => $l ) {
				$l = sanitize_text_field( $l );
				$c = sanitize_text_field( isset( $v['v'][ $i ] ) ? $v['v'][ $i ] : '' );
				if ( '' !== $l || '' !== $c ) $r[] = array( $l, $c );
			}
			return $r;
	}
	return sanitize_text_field( (string) $v );
}

add_action( 'add_meta_boxes', function ( $type ) {
	if ( ! murum_champs( $type ) ) return;
	add_meta_box( 'murum-fiche', 'Fiche', function ( $p ) use ( $type ) {
		wp_nonce_field( 'murum_fiche', 'murum_nonce' );
		foreach ( murum_champs( $type ) as $k => $def ) murum_champ( "murum[$k]", $def, murum_meta( $p->ID, $k ) );
	}, $type, 'normal', 'high' );
	remove_meta_box( 'commentstatusdiv', $type, 'normal' );
	remove_meta_box( 'commentsdiv', $type, 'normal' );
}, 20 );

add_action( 'save_post', function ( $id, $p ) {
	$champs = murum_champs( $p->post_type );
	if ( ! $champs || ! isset( $_POST['murum_nonce'] ) || ! wp_verify_nonce( sanitize_key( $_POST['murum_nonce'] ), 'murum_fiche' ) ) return;
	if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $id ) || ! current_user_can( 'edit_post', $id ) ) return;
	$post = isset( $_POST['murum'] ) ? wp_unslash( $_POST['murum'] ) : array(); // phpcs:ignore -- nettoyé champ par champ
	foreach ( $champs as $k => $def ) update_post_meta( $id, "_murum_$k", wp_slash( murum_nettoyer( $def[0], isset( $post[ $k ] ) ? $post[ $k ] : '' ) ) );
}, 10, 2 );

add_filter( 'admin_post_thumbnail_html', fn( $h, $id ) => in_array( get_post_type( $id ), MURUM_FICHES, true ) ? $h . '<p class="description">Format conseillé : 1200 × 600 px. C’est la brique du mur.</p>' : $h, 10, 2 );
