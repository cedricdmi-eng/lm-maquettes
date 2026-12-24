<?php
/** VSF Yacht, thème enfant de Twenty Twenty-Five. */
defined( 'ABSPATH' ) || exit;

const VSF_VERSION = '1.0.1';

add_action( 'after_setup_theme', function () {
	add_editor_style( 'assets/css/site.css' );
	remove_theme_support( 'core-block-patterns' );
}, 20 );

add_action( 'wp_enqueue_scripts', function () {
	$u = get_stylesheet_directory_uri();
	wp_enqueue_style( 'vsf', $u . '/assets/css/site.css', array(), VSF_VERSION );
	wp_enqueue_script( 'vsf', $u . '/assets/js/site.js', array(), VSF_VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );
} );

/* Les états masqués des animations n'existent que si JavaScript est actif. */
add_action( 'wp_head', function () {
	echo "<script>document.documentElement.classList.add('js')</script>\n";
	echo '<link rel="preload" href="' . esc_url( get_theme_file_uri( 'assets/fonts/jost.woff2' ) ) . '" as="font" type="font/woff2" crossorigin>' . "\n";
	$d = is_singular() ? get_post_field( 'post_excerpt', get_queried_object_id() ) : '';
	if ( $d ) {
		printf( "<meta name=\"description\" content=\"%1\$s\">\n<meta property=\"og:description\" content=\"%1\$s\">\n<meta property=\"og:title\" content=\"%2\$s\">\n", esc_attr( $d ), esc_attr( wp_get_document_title() ) );
	}
	echo "<meta name=\"theme-color\" content=\"#061A29\">\n";
}, 1 );

/* La première bannière est l'image principale : chargement prioritaire. */
add_filter( 'render_block_core/cover', function ( $html ) {
	static $n = 0;
	if ( $n++ ) {
		return $html;
	}
	$p = new WP_HTML_Tag_Processor( $html );
	if ( $p->next_tag( 'img' ) ) {
		$p->set_attribute( 'fetchpriority', 'high' );
		$p->set_attribute( 'loading', 'eager' );
	}
	return $p->get_updated_html();
} );

add_filter( 'render_block_core/button', function ( $html ) {
	return preg_replace_callback( '/<a\b([^>]*href="https?:\/\/(?:[^"]*\.)?(?:yachtworld\.com|vpy\.ca|docs\.google\.com)[^"]*"[^>]*)>/', function ( $m ) {
		return str_contains( $m[1], 'target=' ) ? $m[0] : '<a' . $m[1] . ' target="_blank" rel="noopener">';
	}, $html );
} );

require __DIR__ . '/inc/devis.php';

/* Création unique des pages et des images à l'activation (dossier retiré ensuite). */
add_action( 'after_switch_theme', function () {
	$f = __DIR__ . '/setup/run.php';
	if ( is_readable( $f ) && ! get_option( 'vsf_setup_fait' ) ) {
		require $f;
	}
} );
