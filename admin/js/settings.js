jQuery(function ($) {
	const $input = $('#ninoxa-live-search-keyboard-shortcut');
	const $preview = $('[data-ninoxa-shortcut-preview]');
	const $status = $('[data-ninoxa-shortcut-status]');
	const $clear = $('[data-ninoxa-shortcut-clear]');
	const modifierKeys = ['control', 'shift', 'alt', 'meta'];

	// Maps event.code to the canonical key character for symbol keys.
	// This prevents Shift from mutating the captured key (e.g. Shift+/ would
	// otherwise produce "?" from event.key instead of the intended "/").
	const codeToKey = {
		Slash: '/',
		Period: '.',
		Comma: ',',
		Semicolon: ';',
		Quote: "'",
		BracketLeft: '[',
		BracketRight: ']',
		Backquote: '`',
		Minus: '-',
		Equal: '='
	};

	const keyAliases = {
		esc: 'escape',
		return: 'enter',
		spacebar: 'space',
		' ': 'space',
		slash: '/',
		up: 'arrowup',
		down: 'arrowdown',
		left: 'arrowleft',
		right: 'arrowright'
	};
	const keyLabels = {
		escape: 'Escape',
		enter: 'Enter',
		space: 'Space',
		backspace: 'Backspace',
		tab: 'Tab',
		delete: 'Delete',
		insert: 'Insert',
		home: 'Home',
		end: 'End',
		pageup: 'Page Up',
		pagedown: 'Page Down',
		arrowup: 'Arrow Up',
		arrowdown: 'Arrow Down',
		arrowleft: 'Arrow Left',
		arrowright: 'Arrow Right'
	};

	if (!$input.length || !$preview.length || !$status.length || !$clear.length) {
		return;
	}

	/**
	 * Resolve the physical key character from a keyboard event.
	 * Uses event.code for symbol keys so that Shift does not change the
	 * character (e.g. Shift+/ stays "/", not "?").
	 */
	function getCanonicalKey(event) {
		if (codeToKey[event.code] !== undefined) {
			return codeToKey[event.code];
		}

		if (/^Key[A-Z]$/.test(event.code)) {
			return event.code.slice(3).toLowerCase();
		}

		if (/^Digit[0-9]$/.test(event.code)) {
			return event.code.slice(5);
		}

		return event.key.toLowerCase();
	}

	function normalizeKey(key) {
		const normalizedKey = String(key || '').trim().toLowerCase();

		return keyAliases[normalizedKey] || normalizedKey;
	}

	function formatKeyLabel(key) {
		const normalizedKey = normalizeKey(key);

		if (keyLabels[normalizedKey]) {
			return keyLabels[normalizedKey];
		}

		if (1 === normalizedKey.length) {
			return normalizedKey.toUpperCase();
		}

		return normalizedKey.replace(/[-_]/g, ' ').replace(/\b\w/g, function (character) {
			return character.toUpperCase();
		});
	}

	function setStatus(message, state) {
		$status.text(message);
		$status.attr('data-state', state || 'idle');
	}

	function setShortcutValue(value) {
		const normalizedValue = String(value || '').trim();

		if ('' === normalizedValue) {
			$input.val('');
			$preview.text(ninoxaLiveSearchSettings.disabledLabel);
			$preview.attr('data-state', 'disabled');
			return;
		}

		$input.val(normalizedValue);
		$preview.text(normalizedValue);
		$preview.attr('data-state', 'active');
	}

	function buildShortcut(event) {
		const canonicalKey = getCanonicalKey(event);
		const normalizedKey = normalizeKey(canonicalKey);

		if (!normalizedKey || modifierKeys.indexOf(normalizedKey) !== -1) {
			return '';
		}

		const parts = [];

		if (event.ctrlKey) {
			parts.push('Ctrl');
		}

		if (event.altKey) {
			parts.push('Alt');
		}

		if (event.shiftKey) {
			parts.push('Shift');
		}

		if (event.metaKey) {
			parts.push('Cmd');
		}

		parts.push(formatKeyLabel(normalizedKey));

		return parts.join(' + ');
	}

	function clearShortcut() {
		setShortcutValue('');
		setStatus(ninoxaLiveSearchSettings.captureCleared, 'idle');
	}

	// Tracks non-modifier keys currently held so we can detect invalid combos
	// like Enter+S where neither key is a recognised modifier.
	const pressedNonModifiers = new Set();

	$input.on('focus click', function () {
		setStatus(ninoxaLiveSearchSettings.captureReady, 'listening');
		$input.trigger('select');
	});

	$input.on('blur', function () {
		pressedNonModifiers.clear();
		setStatus(ninoxaLiveSearchSettings.capturePrompt, 'idle');
	});

	$input.on('keyup', function (event) {
		const normalizedKey = normalizeKey(getCanonicalKey(event));

		if (modifierKeys.indexOf(normalizedKey) === -1) {
			pressedNonModifiers.delete(event.code || normalizedKey);
		}
	});

	$input.on('keydown', function (event) {
		const canonicalKey = getCanonicalKey(event);
		const normalizedKey = normalizeKey(canonicalKey);
		const isClearKey = ('backspace' === normalizedKey || 'delete' === normalizedKey) && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey;
		const isModifier = modifierKeys.indexOf(normalizedKey) !== -1;

		if (isClearKey) {
			event.preventDefault();
			pressedNonModifiers.clear();
			clearShortcut();
			return;
		}

		if (isModifier) {
			event.preventDefault();
			setStatus(ninoxaLiveSearchSettings.captureNeedKey, 'listening');
			return;
		}

		// Reject invalid combos where a non-modifier key is already held
		// (e.g. user holds Enter then presses S — Enter is not a modifier).
		if (pressedNonModifiers.size > 0) {
			event.preventDefault();
			setStatus(ninoxaLiveSearchSettings.captureInvalidCombo, 'error');
			return;
		}

		const shortcut = buildShortcut(event);

		if ('' === shortcut) {
			return;
		}

		event.preventDefault();
		pressedNonModifiers.add(event.code || canonicalKey);
		setShortcutValue(shortcut);
		setStatus(ninoxaLiveSearchSettings.captureSaved, 'listening');
	});

	$clear.on('click', function () {
		clearShortcut();
		$input.trigger('focus');
	});

	setShortcutValue($input.val());
	setStatus(ninoxaLiveSearchSettings.capturePrompt, 'idle');

	// Initialise wp-color-picker on all colour inputs in this settings page.
	$('.ninoxa-settings__input--color').wpColorPicker();

	function initLookFeelPreview() {
		const $preview = $('[data-ninoxa-look-preview]');
		const $preset = $('#ninoxa-live-search-look-preset');
		const $custom = $('#ninoxa-look-custom-options');

		if (!$preview.length) {
			return;
		}

		function updatePreview() {
			const isCustom = $preset.val() === 'custom';
			$custom.toggleClass('is-expanded', isCustom);
			$preview.toggleClass('is-theme-preset', !isCustom);

			if (!isCustom) {
				$preview.removeAttr('style');
				return;
			}

			const values = {
				accent: $('#ninoxa-live-search-look-accent-color').val(),
				inputBackground: $('#ninoxa-live-search-look-input-background').val(),
				inputText: $('#ninoxa-live-search-look-input-text').val(),
				border: $('#ninoxa-live-search-look-border-color').val(),
				resultsBackground: $('#ninoxa-live-search-look-results-background').val(),
				resultsText: $('#ninoxa-live-search-look-results-text').val(),
				link: $('#ninoxa-live-search-look-link-color').val(),
				separator: $('#ninoxa-live-search-look-separator-color').val(),
				separatorWidth: Math.min(10, Math.max(0, parseInt($('#ninoxa-live-search-look-separator-width').val(), 10) || 0)),
				selectedBackground: $('#ninoxa-live-search-look-selected-background').val(),
				selectedText: $('#ninoxa-live-search-look-selected-text').val(),
				selectedBorder: $('#ninoxa-live-search-look-selected-border').val(),
				radius: Math.min(32, Math.max(0, parseInt($('#ninoxa-live-search-look-border-radius').val(), 10) || 0))
			};

			$preview.css({
				'--ninoxa-look-accent': values.accent,
				'--ninoxa-look-input-background': values.inputBackground,
				'--ninoxa-look-input-text': values.inputText,
				'--ninoxa-look-border': values.border,
				'--ninoxa-look-results-background': values.resultsBackground,
				'--ninoxa-look-results-text': values.resultsText,
				'--ninoxa-look-link': values.link,
				'--ninoxa-look-separator': values.separator,
				'--ninoxa-look-separator-width': values.separatorWidth + 'px',
				'--ninoxa-look-selected-background': values.selectedBackground,
				'--ninoxa-look-selected-text': values.selectedText,
				'--ninoxa-look-selected-border': values.selectedBorder,
				'--ninoxa-look-radius': values.radius + 'px'
			});
		}

		$preset.on('change input', updatePreview);
		$(document).on('change input irischange', '.ninoxa-settings__input--color', updatePreview);
		$('#ninoxa-live-search-look-border-radius').on('change input', updatePreview);
		$('#ninoxa-live-search-look-separator-width').on('change input', updatePreview);
		updatePreview();
	}

	// -------------------------------------------------------------------------
	// Tab navigation (hash-based)
	// -------------------------------------------------------------------------
	function initTabs() {
		var validTabs = ['general', 'loading', 'matching', 'look-feel', 'about'];

		function activateTab(tabId) {
			if (validTabs.indexOf(tabId) === -1) { tabId = 'general'; }

			$('.ninoxa-settings-tabs .nav-tab').each(function () {
				var isActive = $(this).data('ninoxa-tab') === tabId;
				$(this).toggleClass('nav-tab-active', isActive);
				if (isActive) {
					$(this).attr('aria-current', 'page');
				} else {
					$(this).removeAttr('aria-current');
				}
			});

			$('.ninoxa-tab-pane').each(function () {
				$(this).toggleClass('is-active', $(this).data('tab') === tabId);
			});

			$('.ninoxa-submit-row').toggle(tabId !== 'about');

			$('.ninoxa-settings-sidebar .sidebar-tip').each(function () {
				$(this).toggle($(this).data('sidebar-tab') === tabId);
			});
		}

		function getActiveTab() {
			var hash = window.location.hash.replace('#', '');
			return hash || 'general';
		}

		activateTab(getActiveTab());

		$('.ninoxa-settings-tabs .nav-tab').on('click', function (e) {
			e.preventDefault();
			var tabId = $(this).data('ninoxa-tab');
			window.location.hash = '#' + tabId;
			activateTab(tabId);
		});

		$(window).on('hashchange', function () { activateTab(getActiveTab()); });
	}

	// -------------------------------------------------------------------------
	// Collapsible sections — set initial state from checkbox on page load
	// -------------------------------------------------------------------------
	function initCollapsibleSections() {
		$('[data-controls]').each(function () {
			var targetId = $(this).data('controls');
			var $target = $('#' + targetId);
			if ($target.length) {
				$target.toggleClass('is-expanded', $(this).prop('checked'));
			}
		});
	}

	// -------------------------------------------------------------------------
	// Toggle controls — expand / collapse on checkbox change
	// -------------------------------------------------------------------------
	function initToggleControls() {
		$(document).on('change', '[data-controls]', function () {
			var targetId = $(this).data('controls');
			var $target = $('#' + targetId);
			if ($target.length) {
				$target.toggleClass('is-expanded', $(this).prop('checked'));
			}
		});
	}

	initLookFeelPreview();
	initTabs();
	initCollapsibleSections();
	initToggleControls();
});