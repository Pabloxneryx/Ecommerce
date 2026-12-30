</main>
<footer class="pied boite">
<div class="cols">
<div><span class="logo" role="img" aria-label="muRum"></span><p><?php echo esc_html( murum_reglage( 'rue' ) . ', ' . murum_reglage( 'cp' ) . ' ' . murum_reglage( 'ville' ) ); ?><br><?php echo nl2br( esc_html( murum_reglage( 'horaires' ) ) ); ?></p></div>
<?php murum_menu(); ?>
<ul><?php foreach ( array( 'instagram' => 'Instagram', 'facebook' => 'Facebook', 'youtube' => 'YouTube', 'linkedin' => 'LinkedIn' ) as $k => $t ) if ( murum_reglage( $k ) ) echo '<li><a href="' . esc_url( murum_reglage( $k ) ) . '">' . esc_html( $t ) . '</a></li>'; ?></ul>
<ul><li><a href="<?php echo esc_url( murum_tel( murum_reglage( 'tel' ) ) ); ?>"><?php echo esc_html( murum_reglage( 'tel' ) ); ?></a></li><li><a href="mailto:<?php echo esc_attr( murum_reglage( 'email' ) ); ?>"><?php echo esc_html( murum_reglage( 'email' ) ); ?></a></li><li><a href="<?php echo esc_url( home_url( '/presse/' ) ); ?>">Presse</a></li></ul>
</div>
<form class="lettre" id="newsletter" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
<?php murum_avis( array( 'abonne' => 'Merci, votre adresse est enregistrée.', 'email' => 'Cette adresse e-mail n’est pas valide.', 'trop-abonne' => 'Trop d’essais. Réessayez dans une heure.' ) ); ?>
<input type="hidden" name="action" value="murum_abonne"><input class="piege" name="site_web" tabindex="-1" autocomplete="off" aria-hidden="true">
<label>Recevoir la newsletter<input type="email" name="email" autocomplete="email" placeholder="Votre e-mail" required></label><button class="bouton">S’inscrire</button>
</form>
<p class="bas"><a href="<?php echo esc_url( home_url( '/mentions-legales/' ) ); ?>">Mentions légales</a><a href="<?php echo esc_url( home_url( '/politique-de-confidentialite/' ) ); ?>">Politique de confidentialité</a></p>
</footer>
<?php wp_footer(); ?>
</body>
</html>
