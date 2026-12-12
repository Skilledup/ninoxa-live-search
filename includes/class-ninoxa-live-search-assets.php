<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register frontend plugin assets.
 */
class Ninoxa_Live_Search_Assets {
	/**
	 * Hook registration.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_frontend_assets' ) );
	}

	/**
	 * Enqueue frontend scripts and styles.
	 *
	 * @return void
	 */
	public function enqueue_frontend_assets() {
		wp_enqueue_script( 'jquery' );
		wp_enqueue_script(
			'live-search',
			NINOXA_LIVE_SEARCH_URL . 'assets/js/live-search.js',
			array( 'jquery' ),
			NINOXA_LIVE_SEARCH_VERSION,
			true
		);

		wp_enqueue_style(
			'live-search-style',
			NINOXA_LIVE_SEARCH_URL . 'assets/css/style.css',
			array(),
			NINOXA_LIVE_SEARCH_VERSION
		);

		// Output CSS custom properties for spinner color/size so JS does not need to
		// touch inline styles and themes cannot override the scoped variables.
		$size_map = array(
			'small'  => '14px',
			'medium' => '16px',
			'large'  => '20px',
		);
		$spinner_color    = sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'loading_spinner_color' ) );
		$spinner_color    = $spinner_color ? $spinner_color : '#3498db';
		$spinner_size_key = Ninoxa_Live_Search_Options::get( 'loading_spinner_size' );
		$spinner_size     = isset( $size_map[ $spinner_size_key ] ) ? $size_map[ $spinner_size_key ] : '16px';
		$spinner_offset   = absint( Ninoxa_Live_Search_Options::get( 'loading_spinner_offset' ) );
		$spinner_offset   = $spinner_offset ? $spinner_offset : 12;
		$sweep_speed      = Ninoxa_Live_Search_Options::get( 'loading_sweep_speed' );
		$allowed_speeds   = array( '0.8s', '1.4s', '2.0s' );
		if ( ! in_array( $sweep_speed, $allowed_speeds, true ) ) {
			$sweep_speed = '1.4s';
		}

		$look_values = array(
			'--ninoxa-spinner-color'   => $spinner_color,
			'--ninoxa-spinner-size'    => $spinner_size,
			'--ninoxa-spinner-offset'  => $spinner_offset . 'px',
			'--ninoxa-sweep-duration'  => $sweep_speed,
		);

		$is_custom_look = 'custom' === Ninoxa_Live_Search_Options::get( 'look_preset' );

		if ( $is_custom_look ) {
			$look_values = array_merge( $look_values, array(
				'--ninoxa-look-accent'            => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_accent_color' ) ) ?: '#0073aa',
				'--ninoxa-look-input-background'  => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_input_background' ) ) ?: '#ffffff',
				'--ninoxa-look-input-text'        => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_input_text' ) ) ?: '#333333',
				'--ninoxa-look-border'            => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_border_color' ) ) ?: '#dddddd',
				'--ninoxa-look-results-background'=> sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_results_background' ) ) ?: '#ffffff',
				'--ninoxa-look-results-text'      => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_results_text' ) ) ?: '#333333',
				'--ninoxa-look-link'              => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_link_color' ) ) ?: '#0073aa',
				'--ninoxa-look-separator'         => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_separator_color' ) ) ?: '#eeeeee',
				'--ninoxa-look-selected-background' => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_selected_background' ) ) ?: '#e6f3ff',
				'--ninoxa-look-selected-text'       => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_selected_text' ) ) ?: '#0073aa',
				'--ninoxa-look-selected-border'     => sanitize_hex_color( Ninoxa_Live_Search_Options::get( 'look_selected_border' ) ) ?: '#0073aa',
			) );
			$radius = absint( Ninoxa_Live_Search_Options::get( 'look_border_radius' ) );
			$radius = min( $radius, 32 );
			$look_values['--ninoxa-look-radius'] = $radius . 'px';
			$separator_width = min( absint( Ninoxa_Live_Search_Options::get( 'look_separator_width' ) ), 10 );
			$look_values['--ninoxa-look-separator-width'] = $separator_width . 'px';
		}

		$inline_css = '.search-input-wrapper, .live-search-results{' . implode( '', array_map(
			static function ( $value, $key ) {
				return $key . ':' . $value . ';';
			},
			array_values( $look_values ),
			array_keys( $look_values )
		) ) . '}';

		// Apply Search Field Look & Feel to real inputs (.ninoxa-live-search-input).
		if ( $is_custom_look ) {
			$inline_css .= '.search-input-wrapper input[type="search"],.search-input-wrapper input[name="s"],.search-input-wrapper .ninoxa-live-search-input{'
				. 'background:var(--ninoxa-look-input-background);'
				. 'color:var(--ninoxa-look-input-text);'
				. 'border:1px solid var(--ninoxa-look-border);'
				. 'border-radius:var(--ninoxa-look-radius);'
				. '}';
		}

		wp_add_inline_style( 'live-search-style', $inline_css );

		wp_localize_script(
			'live-search',
			'liveSearchData',
			array(
				'ajaxurl'              => admin_url( 'admin-ajax.php' ),
				'nonce'                => wp_create_nonce( 'live_search_nonce' ),
				'refresh_nonce_action' => 'live_search_refresh_nonce',
				'settings'             => array(
					'keyboardShortcut'       => Ninoxa_Live_Search_Options::get_keyboard_shortcut(),
					'keyboardShortcutLabel'  => Ninoxa_Live_Search_Options::get_keyboard_shortcut_label(),
					'typeToSearchEnabled'    => '1' === Ninoxa_Live_Search_Options::get( 'type_to_search_enabled' ),
					'focusEffectsEnabled'    => '0' !== Ninoxa_Live_Search_Options::get( 'focus_effects_enabled' ),
					'loadingSpinnerEnabled'  => '0' !== Ninoxa_Live_Search_Options::get( 'loading_spinner_enabled' ),
					'loadingSpinnerPosition' => Ninoxa_Live_Search_Options::get( 'loading_spinner_position' ) ?: 'right',
					'loadingSweepEnabled'    => '0' !== Ninoxa_Live_Search_Options::get( 'loading_sweep_enabled' ),
					'matching'               => array(
						'enabled'     => '1' === Ninoxa_Live_Search_Options::get( 'search_matching_enabled' ),
						'defaultMode' => Ninoxa_Live_Search_Options::get_default_match_mode(),
						'modes'       => Ninoxa_Live_Search_Options::get_enabled_match_modes(),
					),
				),
				'i18n'                 => array(
					'search_suggestions'    => __( 'Search suggestions', 'ninoxa-live-search' ),
					'one_suggestion'        => __( '1 suggestion available', 'ninoxa-live-search' ),
					/* translators: %d is the number of suggestions available. */
					'suggestions_available' => __( '%d suggestions available', 'ninoxa-live-search' ),
					'search_unavailable'    => __( 'Search temporarily unavailable. Please try again.', 'ninoxa-live-search' ),
					'nonce_refresh_failed'  => __( 'Search security token refresh failed', 'ninoxa-live-search' ),
					'search_failed'         => __( 'Search request failed', 'ninoxa-live-search' ),
					'matching_label'        => __( 'Matching', 'ninoxa-live-search' ),
					/* translators: %s is the matching mode label, e.g. "All words". */
					'matching_mode_selected' => __( 'Matching: %s', 'ninoxa-live-search' ),
				),
			)
		);
	}
}