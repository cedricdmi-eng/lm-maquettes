<?php
/** Formulaire de demande de devis : [vsf_devis]. Destinataire : option vsf_form_to. */
defined( 'ABSPATH' ) || exit;

add_shortcode( 'vsf_devis', function () {
	$etat = isset( $_GET['envoi'] ) ? sanitize_key( wp_unslash( $_GET['envoi'] ) ) : ''; // phpcs:ignore
	$msg  = array(
		'ok'     => 'Merci, votre demande est bien partie. Nous vous répondons dès que possible.',
		'champs' => 'Il manque votre nom, un courriel valide ou votre demande. Complétez ces champs et renvoyez le formulaire.',
		'erreur' => 'La demande n’est pas partie. Réessayez dans quelques minutes ou appelez-nous au 1-866-720-3875.',
	);
	ob_start();
	?>
	<form class="vsf-form" id="devis" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
		<?php if ( isset( $msg[ $etat ] ) ) : ?>
			<p class="vsf-form__msg is-<?php echo esc_attr( $etat ); ?>" role="status"><?php echo esc_html( $msg[ $etat ] ); ?></p>
		<?php endif; ?>
		<input type="hidden" name="action" value="vsf_devis">
		<input type="hidden" name="retour" value="<?php echo esc_attr( wp_make_link_relative( get_permalink() ) ); ?>">
		<input type="hidden" name="delai" value="">
		<p class="vsf-form__piege" aria-hidden="true"><label>Ne pas remplir <input type="text" name="site_web" tabindex="-1" autocomplete="off"></label></p>
		<p><label for="d-nom">Nom</label><input id="d-nom" name="nom" type="text" required autocomplete="name" maxlength="120"></p>
		<p><label for="d-courriel">Courriel</label><input id="d-courriel" name="courriel" type="email" required autocomplete="email" maxlength="160"></p>
		<p><label for="d-tel">Téléphone (facultatif)</label><input id="d-tel" name="tel" type="tel" autocomplete="tel" maxlength="40"></p>
		<p><label for="d-zone">Zone de navigation</label><select id="d-zone" name="zone"><option>Lac Champlain</option><option>Québec et le fleuve Saint-Laurent</option><option>Je ne sais pas encore</option><option>Autre demande (courtage, école, conseil)</option></select></p>
		<p><label for="d-depart">Départ</label><input id="d-depart" name="depart" type="date"></p>
		<p><label for="d-retour">Retour</label><input id="d-retour" name="retour_date" type="date"></p>
		<p class="vsf-form__case"><label><input type="checkbox" name="flexible" value="oui"> Mes dates sont flexibles</label></p>
		<p class="vsf-form__case"><label><input type="checkbox" name="rachat" value="oui"> Je veux l’option de rachat de caution (lac Champlain)</label></p>
		<p class="vsf-form__large"><label for="d-demande">Votre demande</label><textarea id="d-demande" name="demande" rows="5" required maxlength="4000"></textarea></p>
		<p class="vsf-form__large"><button type="submit" class="wp-element-button">Envoyer ma demande</button></p>
	</form>
	<?php
	return preg_replace( '/>\s+</', '><', ob_get_clean() );
} );

function vsf_devis_traiter() {
	$p      = wp_unslash( $_POST ); // phpcs:ignore
	$t      = fn( $k ) => isset( $p[ $k ] ) && is_string( $p[ $k ] ) ? sanitize_text_field( $p[ $k ] ) : '';
	$chemin = $t( 'retour' );
	$base   = home_url( preg_match( '#^/(?!/)[\w\-/]*$#', $chemin ) ? $chemin : '/contact/' );
	$fin    = function ( $etat ) use ( $base ) {
		wp_safe_redirect( add_query_arg( 'envoi', $etat, $base ) . '#devis', 303 );
		exit;
	};
	// Robots : champ piège rempli ou envoi en moins de 3 secondes. On répond comme si tout allait bien.
	if ( '' !== $t( 'site_web' ) || ( '' !== $t( 'delai' ) && (int) $t( 'delai' ) < 3000 ) ) {
		$fin( 'ok' );
	}
	$nom      = $t( 'nom' );
	$courriel = sanitize_email( $t( 'courriel' ) );
	$demande  = isset( $p['demande'] ) && is_string( $p['demande'] ) ? sanitize_textarea_field( $p['demande'] ) : '';
	if ( ! $nom || ! is_email( $courriel ) || ! $demande ) {
		$fin( 'champs' );
	}
	$cle = 'vsf_d_' . md5( $_SERVER['REMOTE_ADDR'] ?? '' );
	$n   = (int) get_transient( $cle );
	if ( $n >= 6 ) {
		$fin( 'erreur' );
	}
	set_transient( $cle, $n + 1, HOUR_IN_SECONDS );
	$corps = "Nom : $nom\nCourriel : $courriel\nTéléphone : {$t( 'tel' )}\nZone : {$t( 'zone' )}\nDépart : {$t( 'depart' )}\nRetour : {$t( 'retour_date' )}\n"
		. 'Dates flexibles : ' . ( $t( 'flexible' ) ? 'oui' : 'non' ) . "\n"
		. 'Rachat de caution : ' . ( $t( 'rachat' ) ? 'oui' : 'non' ) . "\n\n$demande\n";
	$ok = wp_mail( get_option( 'vsf_form_to', 'contact@lm-web.ca' ), 'Demande de devis : ' . $nom, $corps, array( 'Reply-To: ' . str_replace( array( '<', '>', '"', ',' ), '', $nom ) . ' <' . $courriel . '>' ) );
	$fin( $ok ? 'ok' : 'erreur' );
}
add_action( 'admin_post_vsf_devis', 'vsf_devis_traiter' );
add_action( 'admin_post_nopriv_vsf_devis', 'vsf_devis_traiter' );
