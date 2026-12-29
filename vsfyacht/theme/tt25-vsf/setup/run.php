<?php
/** Exécuté une seule fois : images, pages, menu, réglages. */
defined( 'ABSPATH' ) || exit;
if ( ! add_option( 'vsf_setup_fait', gmdate( 'c' ), '', false ) ) {
	return;
}
require_once ABSPATH . 'wp-admin/includes/image.php';
require_once ABSPATH . 'wp-admin/includes/file.php';

$alts = json_decode( file_get_contents( __DIR__ . '/images.json' ), true );
$ids  = array();
foreach ( $alts as $fichier => $alt ) {
	$nom = pathinfo( $fichier, PATHINFO_FILENAME );
	$deja = get_posts( array( 'post_type' => 'attachment', 'post_status' => 'any', 'meta_key' => '_vsf_image', 'meta_value' => $nom, 'fields' => 'ids', 'numberposts' => 1 ) );
	if ( $deja ) {
		$ids[ $nom ] = $deja[0];
		continue;
	}
	$up = wp_upload_bits( $fichier, null, file_get_contents( __DIR__ . '/img/' . $fichier ) );
	if ( ! empty( $up['error'] ) ) {
		continue;
	}
	$type = wp_check_filetype( $up['file'] );
	$id   = wp_insert_attachment( array( 'post_mime_type' => $type['type'], 'post_title' => ucfirst( str_replace( '-', ' ', $nom ) ), 'post_status' => 'inherit' ), $up['file'] );
	wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $up['file'] ) );
	update_post_meta( $id, '_wp_attachment_image_alt', $alt );
	update_post_meta( $id, '_vsf_image', $nom );
	$ids[ $nom ] = $id;
}

$pages = json_decode( file_get_contents( __DIR__ . '/pages.json' ), true );
foreach ( $pages as $slug => $p ) {
	$html = file_get_contents( __DIR__ . "/pages/$slug.html" );
	$html = preg_replace_callback( '/\{\{(url|id):([\w-]+)\}\}/', fn( $m ) => 'id' === $m[1] ? (int) ( $ids[ $m[2] ] ?? 0 ) : wp_get_attachment_url( $ids[ $m[2] ] ?? 0 ), $html );
	$a    = array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $p[0], 'post_excerpt' => $p[1], 'post_content' => $html, 'comment_status' => 'closed' );
	$ex   = get_page_by_path( $slug );
	if ( $ex ) {
		$a['ID'] = $ex->ID;
	}
	// Contenu du thème, sans auteur connecté : on évite que KSES retire des attributs de blocs.
	kses_remove_filters();
	$pid = wp_insert_post( wp_slash( $a ) );
	if ( 'accueil' === $slug ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $pid );
	}
}

$nav = get_posts( array( 'post_type' => 'wp_navigation', 'name' => 'menu-principal', 'numberposts' => 1 ) );
$menu = '';
foreach ( array( 'Lac Champlain' => '/lac-champlain/', 'Québec' => '/quebec/', 'Courtage' => '/courtage/', 'École de voile' => '/#ecole', 'Équipe' => '/equipe/', 'Contact' => '/contact/' ) as $l => $u ) {
	$menu .= '<!-- wp:navigation-link ' . wp_json_encode( array( 'label' => $l, 'url' => $u, 'kind' => 'custom' ), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . " /-->\n";
}
wp_insert_post( wp_slash( array( 'ID' => $nav ? $nav[0]->ID : 0, 'post_type' => 'wp_navigation', 'post_status' => 'publish', 'post_name' => 'menu-principal', 'post_title' => 'Menu principal', 'post_content' => $menu ) ) );

set_theme_mod( 'custom_logo', $ids['logo-vsf-yacht-blanc'] ?? 0 );
update_option( 'site_logo', $ids['logo-vsf-yacht-blanc'] ?? 0 );
update_option( 'blogname', 'VSF Yacht' );
update_option( 'blogdescription', 'Le multi-service de la mer' );
update_option( 'permalink_structure', '/%postname%/' );
update_option( 'blog_public', '0' );
update_option( 'default_comment_status', 'closed' );
update_option( 'default_ping_status', 'closed' );
update_option( 'timezone_string', 'America/Toronto' );
add_option( 'vsf_form_to', 'contact@lm-web.ca', '', false );
flush_rewrite_rules();
update_option( 'vsf_setup_fait', gmdate( 'c' ), false );
