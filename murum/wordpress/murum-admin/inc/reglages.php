<?php
defined( 'ABSPATH' ) || exit;

/* Réglages du site : onglet => [titre, champs => [type, libellé, aide, valeur par défaut]] */
function murum_onglets() {
	$lieux = array(
		array( 'Création', 'Une vision transversale de la création artistique, pluridisciplinaire, ouverte à toutes les formes.', 'Beaux-arts|Arts plastiques|Street art|Design|Typographie|Illustration|Bande dessinée|Photographie|Vidéo|3D|Scénographie|Sculpture|Chorégraphie|Architecture|Musique|Écriture|Gastronomie' ),
		array( 'Production', 'Un espace pluriel dédié à la production artistique.', 'Ateliers d’artiste|Ateliers partagés|Espace de coworking créatif|Atelier de sérigraphie|Atelier de gravure|Atelier de fabrication partagé|Studio photo' ),
		array( 'Édition', 'Une palette étendue de moyens d’expression artistique.', 'Tirage sérigraphie série limitée|Édition livre série limitée|Monoprint|Risographie|Micro-édition|Reliure artisanale|Impression 3D|Découpe laser|Labo photo' ),
		array( 'Échanges', 'Un creuset créatif des pratiques artistiques, dynamisé par l’association « l’Atelier des Beaux-Arts ».', 'Collaborations|Journées d’échanges|Transmissions thématiques d’expériences|Ateliers partagés d’artiste|Appels à projet|Résidences d’artiste|Plateforme numérique d’échanges et de partages|Pôle de compétences|Collection de monographies d’artistes|Portraits et témoignages d’artiste (série web documentaire)' ),
		array( 'Convergences', 'Une invitation à la découverte d’œuvres et d’artistes, accessible et conviviale, orientée vers l’émergence d’idées et de perspectives nouvelles.', 'Programmation|Conférences|Soirées thématiques autour de la création artistique|Masterclass|Chemins d’art|Site internet et réseaux sociaux|Séries web documentaires|Conférences live et diffusion web' ),
		array( 'Exposition', 'Un espace permanent, in situ, consacré à la découverte des œuvres. Et des lieux associés, publics ou privés, éphémères ou pérennes, physiques et numériques, investis pour stimuler l’accès à l’art et irriguer l’itinérance des œuvres.', 'Programmation d’expositions|Performances d’artistes|Événements éphémères|Projections' ),
	);
	$l = array( 'lieu_texte' => array( 'zone', 'Présentation', 'Laissez une ligne vide entre deux paragraphes.', "muRum est un mot latin qui signifie « le mur » et duquel nous avons imaginé un concept. Symboliquement, celui sur lequel se fixe la fresque, le tableau ou la projection, à la fois finalité de la création artistique et lieu de rencontre avec son public.\n\nVéritable creuset artistique, catalyseur d’énergies, plateforme d’échanges et de rencontres : c’est l’esprit du Bateau-Lavoir, de la Maison Jaune d’Arles et de la Factory d’Andy Warhol qui s’invite.\n\nmuRum, c’est une vision inspirante de la création artistique, nécessairement pluridisciplinaire, collaborative et connectée, affranchie des frontières esthétiques et culturelles.\n\nEt c’est un lieu d’exception, ancien atelier de mécanique automobile du quartier des Beaux-Arts de Montpellier, aujourd’hui entièrement dédié à l’émergence de talents, à la création artistique et à sa promotion." ) );
	foreach ( $lieux as $i => $x ) {
		$n = $i + 1;
		$l[ "lieu{$n}_titre" ] = array( 'texte', "Rubrique $n : titre", '', $x[0] );
		$l[ "lieu{$n}_texte" ] = array( 'zone', "Rubrique $n : texte", '', $x[1] );
		$l[ "lieu{$n}_liste" ] = array( 'lignes', "Rubrique $n : liste", 'Un élément par ligne.', explode( '|', $x[2] ) );
	}
	return array(
		'infos'   => array( 'Coordonnées', array(
			'annonce'   => array( 'texte', 'Bandeau d’annonce', 'Affiché en haut de toutes les pages, par exemple « Vernissage vendredi à 19h ». Laissez vide pour le masquer.', '' ),
			'annonce_url' => array( 'url', 'Lien du bandeau', '', '' ),
			'rue'       => array( 'texte', 'Adresse', '', '5 rue d’Aubeterre' ),
			'cp'        => array( 'texte', 'Code postal', '', '34090' ),
			'ville'     => array( 'texte', 'Ville', '', 'Montpellier' ),
			'horaires'  => array( 'zone', 'Horaires', '', "Ouvert du lundi au vendredi, de 10h à 19h.\nFermé le week-end, sauf événement." ),
			'tel'       => array( 'texte', 'Téléphone', '', '06 12 03 00 08' ),
			'email'     => array( 'email', 'E-mail', 'Les messages du formulaire de contact y sont envoyés.', 'contact@murum.fr' ),
			'stage'     => array( 'email', 'E-mail pour les stages', '', 'stage@murum.fr' ),
			'instagram' => array( 'url', 'Instagram', '', 'https://www.instagram.com/murum.montpellier' ),
			'facebook'  => array( 'url', 'Facebook', '', 'https://www.facebook.com/muRum.montpellier' ),
			'youtube'   => array( 'url', 'YouTube', '', 'https://www.youtube.com/channel/UC6_2boHHPGWZDFyDTPwWgnw' ),
			'linkedin'  => array( 'url', 'LinkedIn', '', 'https://www.linkedin.com/company/murum' ),
		) ),
		'accueil' => array( 'Accueil', array(
			'mur'         => array( 'mur', 'Le mur', 'Choisissez l’artiste de chaque brique. La couverture de sa fiche s’affiche.', array() ),
			'titre'       => array( 'texte', 'Titre', '', 'Accélérateur de particules artistiques' ),
			'intro'       => array( 'zone', 'Phrase d’introduction', '', 'Ateliers d’artistes, sérigraphie, gravure et expositions dans un ancien garage du quartier des Beaux-Arts, à Montpellier.' ),
			'mot_titre'   => array( 'texte', 'Présentation : titre', '', 'En latin, murum signifie « le mur ».' ),
			'mot_texte'   => array( 'zone', 'Présentation : texte', 'Laissez une ligne vide entre deux paragraphes.', "Celui sur lequel se fixe la fresque, le tableau ou la projection. À la fois la finalité de la création et le lieu de rencontre avec son public.\n\nmuRum est un ancien atelier de mécanique automobile, aujourd’hui entièrement dédié à l’émergence de talents, à la création artistique et à sa promotion. L’esprit du Bateau-Lavoir, de la Maison Jaune d’Arles et de la Factory d’Andy Warhol s’y invite." ),
			'prod_titre'  => array( 'texte', 'Bloc orange : titre', 'Les deux listes viennent des rubriques 2 et 3 de l’onglet « Le lieu ».', 'Produire et éditer sur place' ),
			'prod_texte'  => array( 'zone', 'Bloc orange : texte', '', 'Artiste, entreprise, institution, association ou particulier : parlons de votre projet.' ),
			'photo'       => array( 'image', 'Photo de l’atelier', 'Elle est imprimée en orange, comme une sérigraphie.', 0 ),
		) ),
		'lieu'    => array( 'Le lieu', $l ),
		'maum'    => array( 'M·A·U·M', array(
			'maum_titre' => array( 'texte', 'Titre', 'Laissez vide pour masquer ce bloc sur le site.', 'M·A·U·M' ),
			'maum_texte' => array( 'zone', 'Texte', '', 'Musée Arts Urbains Montpellier, un projet porté par muRum.' ),
			'maum_url'   => array( 'url', 'Lien', '', 'https://maum.murum.fr' ),
			'maum_photo' => array( 'image', 'Photo', '', 0 ),
		) ),
	);
}

function murum_reglage( $cle ) {
	static $defauts = null;
	if ( null === $defauts ) {
		$defauts = array();
		foreach ( murum_onglets() as $o ) foreach ( $o[1] as $k => $d ) $defauts[ $k ] = $d[3];
	}
	$o = get_option( 'murum', array() );
	return array_key_exists( $cle, $o ) ? $o[ $cle ] : ( isset( $defauts[ $cle ] ) ? $defauts[ $cle ] : '' );
}

/* Gabarit du mur d'accueil : 14 briques, 1 = demi-brique */
const MURUM_MUR = array( 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0 );

function murum_champ_mur( $v ) {
	$tous = get_posts( array( 'post_type' => 'artiste', 'numberposts' => -1, 'orderby' => 'title', 'order' => 'ASC' ) );
	echo '<div class="murum-champ murum-mur"><p class="murum-label">Le mur</p><div><div class="murum-facade"><div class="murum-enseigne">Titre et introduction</div>';
	foreach ( MURUM_MUR as $i => $demi ) {
		$ici = isset( $v[ $i ] ) ? (int) $v[ $i ] : 0;
		printf( '<div class="murum-brique%s"><select name="murum[mur][]" aria-label="Brique %d"><option value="0">Automatique</option>', $demi ? ' demi' : '', $i + 1 );
		foreach ( $tous as $a ) printf( '<option value="%d" data-img="%s"%s>%s</option>', $a->ID, esc_url( get_the_post_thumbnail_url( $a, 'medium' ) ), selected( $ici, $a->ID, false ), esc_html( $a->post_title ) );
		echo '</select></div>';
	}
	echo '</div><p class="description">Choisissez l’artiste de chaque brique. « Automatique » place un artiste qui n’est pas déjà sur le mur.</p></div></div>';
}

function murum_page_reglages() {
	if ( ! current_user_can( MURUM_CAP ) ) return;
	$onglets = murum_onglets();
	$ici     = isset( $_GET['onglet'], $onglets[ $_GET['onglet'] ] ) ? sanitize_key( $_GET['onglet'] ) : 'infos';
	echo '<div class="wrap murum-page"><h1>Réglages du site</h1>';
	if ( isset( $_GET['ok'] ) ) echo '<div class="notice notice-success is-dismissible"><p>Réglages enregistrés. <a href="' . esc_url( home_url( '/' ) ) . '">Voir le site</a></p></div>';
	echo '<nav class="nav-tab-wrapper">';
	foreach ( $onglets as $k => $o ) printf( '<a class="nav-tab%s" href="%s">%s</a>', $k === $ici ? ' nav-tab-active' : '', esc_url( admin_url( "admin.php?page=murum-reglages&onglet=$k" ) ), esc_html( $o[0] ) );
	echo '</nav><form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="murum_reglages"><input type="hidden" name="onglet" value="' . esc_attr( $ici ) . '">';
	wp_nonce_field( 'murum_reglages' );
	foreach ( $onglets[ $ici ][1] as $k => $d ) 'mur' === $d[0] ? murum_champ_mur( murum_reglage( $k ) ) : murum_champ( "murum[$k]", $d, murum_reglage( $k ) );
	submit_button( 'Enregistrer' );
	echo '</form></div>';
}

add_action( 'admin_post_murum_reglages', function () {
	if ( ! current_user_can( MURUM_CAP ) ) wp_die( 'Accès refusé.', 403 );
	check_admin_referer( 'murum_reglages' );
	$onglets = murum_onglets();
	$ici     = isset( $_POST['onglet'] ) ? sanitize_key( $_POST['onglet'] ) : '';
	if ( ! isset( $onglets[ $ici ] ) ) wp_die( 'Onglet inconnu.' );
	$post = isset( $_POST['murum'] ) ? wp_unslash( $_POST['murum'] ) : array(); // phpcs:ignore -- nettoyé champ par champ
	$o    = get_option( 'murum', array() );
	foreach ( $onglets[ $ici ][1] as $k => $d ) {
		$v       = isset( $post[ $k ] ) ? $post[ $k ] : '';
		$o[ $k ] = 'mur' === $d[0] ? array_slice( array_map( 'absint', (array) $v ), 0, count( MURUM_MUR ) ) : murum_nettoyer( $d[0], $v );
	}
	update_option( 'murum', $o );
	wp_safe_redirect( admin_url( "admin.php?page=murum-reglages&onglet=$ici&ok=1" ) );
	exit;
} );
