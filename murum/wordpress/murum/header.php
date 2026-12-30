<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="saut" href="#contenu">Aller au contenu</a>
<?php if ( $annonce = murum_reglage( 'annonce' ) ) : ?>
<p class="annonce boite"><?php echo murum_reglage( 'annonce_url' ) ? '<a href="' . esc_url( murum_reglage( 'annonce_url' ) ) . '">' . esc_html( $annonce ) . '</a>' : esc_html( $annonce ); ?></p>
<?php endif; ?>
<header class="tete boite">
<a href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="muRum, accueil"><span class="logo"></span></a>
<button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Navigation principale"><?php murum_menu(); ?></nav>
</header>
<main id="contenu">
