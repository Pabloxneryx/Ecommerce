<?php get_header(); $a = murum_reglage( 'rue' ); $v = murum_reglage( 'cp' ) . ' ' . murum_reglage( 'ville' ); ?>
<div class="boite ouverture"><h1>Contact</h1><p class="chapo">Une question, un projet, un lieu à proposer&nbsp;? Écrivez-nous ou passez à l’atelier.</p></div>
<div class="boite contact" style="padding-bottom:var(--vide)"><div>
<p class="grand"><?php echo esc_html( $a ); ?><br><?php echo esc_html( $v ); ?></p>
<dl><dt>Horaires</dt><dd><?php echo nl2br( esc_html( murum_reglage( 'horaires' ) ) ); ?></dd>
<dt>Téléphone</dt><dd><a href="<?php echo esc_url( murum_tel( murum_reglage( 'tel' ) ) ); ?>"><?php echo esc_html( murum_reglage( 'tel' ) ); ?></a></dd>
<dt>Renseignements et projets</dt><dd><a href="mailto:<?php echo esc_attr( murum_reglage( 'email' ) ); ?>"><?php echo esc_html( murum_reglage( 'email' ) ); ?></a></dd>
<?php if ( $s = murum_reglage( 'stage' ) ) : ?><dt>Stages</dt><dd><a href="mailto:<?php echo esc_attr( $s ); ?>"><?php echo esc_html( $s ); ?></a></dd><?php endif; ?></dl>
<a class="bouton clair" href="<?php echo esc_url( 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( "muRum $a $v" ) ); ?>">Itinéraire</a></div>
<form id="formulaire" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
<?php murum_avis( array( 'envoye' => 'Merci, votre message est bien arrivé.', 'incomplet' => 'Il manque votre nom, un e-mail valide ou le message.', 'trop' => 'Trop d’envois. Réessayez dans une heure ou écrivez-nous par e-mail.', 'erreur' => 'Le message n’a pas pu être enregistré. Écrivez-nous par e-mail.' ) ); ?>
<input type="hidden" name="action" value="murum_contact"><input class="piege" name="site_web" tabindex="-1" autocomplete="off" aria-hidden="true">
<label>Nom<input name="nom" autocomplete="name" maxlength="120" required></label>
<label>E-mail<input name="email" type="email" autocomplete="email" required></label>
<label>Téléphone (facultatif)<input name="tel" type="tel" autocomplete="tel" maxlength="40"></label>
<label>Message<textarea name="message" rows="7" maxlength="6000" required></textarea></label>
<button class="bouton">Envoyer le message</button><p class="note">Vos coordonnées servent seulement à vous répondre.</p></form></div>
<?php get_footer();
