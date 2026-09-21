( function ( $ ) {
	'use strict';

	var cfg = window.PetalFormsBuilder || {};
	var state = {
		formId: cfg.formId || 0,
		title: '',
		fields: [],
		settings: {},
		selectedFieldId: null,
		mode: 'field', // 'field' | 'settings'
	};

	function uid() {
		return 'f' + Math.random().toString( 36 ).slice( 2, 10 );
	}

	function defaultFieldFor( type ) {
		var label = ( cfg.fieldTypes[ type ] && cfg.fieldTypes[ type ].label ) || type;
		var field = {
			id: uid(),
			type: type,
			label: label,
			placeholder: '',
			required: false,
		};
		if ( cfg.choiceTypes.indexOf( type ) !== -1 ) {
			field.choices = [ 'Option 1', 'Option 2' ];
		}
		if ( 'html' === type ) {
			field.content = '<p>Some helpful text…</p>';
		}
		if ( 'hidden' === type ) {
			field.default = '';
		}
		if ( 'number' === type ) {
			field.min = '';
			field.max = '';
		}
		return field;
	}

	/* ---------------- Rendering ---------------- */

	function escapeHtml( str ) {
		return $( '<div>' ).text( str == null ? '' : str ).html();
	}

	function renderShell() {
		var $root = $( '#petalforms-builder-root' );
		$root.html(
			'<div class="petalforms-builder">' +
				'<div class="petalforms-builder-header">' +
					'<input type="text" id="qf-form-title" class="qf-form-title-input" placeholder="' + escapeHtml( cfg.i18n.untitledForm ) + '">' +
					'<div class="petalforms-builder-header-actions">' +
						'<span id="qf-save-status" class="qf-save-status"></span>' +
						'<button type="button" class="button" id="qf-tab-settings-btn">Form Settings</button>' +
						'<button type="button" class="button button-primary" id="qf-save-form">Save Form</button>' +
					'</div>' +
				'</div>' +
				'<div class="petalforms-builder-body">' +
					'<div class="petalforms-builder-palette">' +
						'<h3>Add Fields</h3>' +
						'<div id="qf-palette" class="qf-palette-list"></div>' +
					'</div>' +
					'<div class="petalforms-builder-canvas-wrap">' +
						'<h3>Form Preview</h3>' +
						'<div id="qf-canvas" class="qf-canvas"></div>' +
					'</div>' +
					'<div class="petalforms-builder-settings">' +
						'<div id="qf-field-settings"></div>' +
					'</div>' +
				'</div>' +
			'</div>'
		);

		renderPalette();
		$( '#qf-form-title' ).val( state.title );
	}

	function renderPalette() {
		var $palette = $( '#qf-palette' ).empty();
		Object.keys( cfg.fieldTypes ).forEach( function ( type ) {
			var t = cfg.fieldTypes[ type ];
			var $item = $(
				'<button type="button" class="qf-palette-item" data-type="' + type + '">' +
					'<span class="dashicons ' + t.icon + '"></span> ' + escapeHtml( t.label ) +
				'</button>'
			);
			$item.on( 'click', function () {
				var field = defaultFieldFor( type );
				state.fields.push( field );
				state.selectedFieldId = field.id;
				renderCanvas();
				renderInspector();
			} );
			$palette.append( $item );
		} );
	}

	function renderCanvas() {
		var $canvas = $( '#qf-canvas' ).empty();

		if ( ! state.fields.length ) {
			$canvas.append( '<p class="qf-hint">Click a field on the left to add it to your form.</p>' );
			return;
		}

		state.fields.forEach( function ( field ) {
			var t = cfg.fieldTypes[ field.type ] || { label: field.type };
			var $row = $(
				'<div class="qf-canvas-field' + ( state.selectedFieldId === field.id ? ' is-selected' : '' ) + '" data-field-id="' + field.id + '">' +
					'<div class="qf-canvas-field-handle" title="Drag to reorder">&#9776;</div>' +
					'<div class="qf-canvas-field-body">' +
						'<label>' + escapeHtml( field.label ) + ( field.required ? ' <span class="qf-req">*</span>' : '' ) + '</label>' +
						'<div class="qf-canvas-field-preview">' + previewControl( field ) + '</div>' +
					'</div>' +
					'<button type="button" class="qf-canvas-field-remove" title="Remove field">&times;</button>' +
				'</div>'
			);

			$row.on( 'click', function ( e ) {
				if ( $( e.target ).hasClass( 'qf-canvas-field-remove' ) ) {
					return;
				}
				state.selectedFieldId = field.id;
				state.mode = 'field';
				renderCanvas();
				renderInspector();
			} );

			$row.find( '.qf-canvas-field-remove' ).on( 'click', function ( e ) {
				e.stopPropagation();
				if ( ! window.confirm( cfg.i18n.confirmDelete ) ) {
					return;
				}
				state.fields = state.fields.filter( function ( f ) {
					return f.id !== field.id;
				} );
				if ( state.selectedFieldId === field.id ) {
					state.selectedFieldId = null;
				}
				renderCanvas();
				renderInspector();
			} );

			$canvas.append( $row );
		} );

		$canvas.sortable( {
			handle: '.qf-canvas-field-handle',
			axis: 'y',
			update: function () {
				var order = $canvas.find( '.qf-canvas-field' ).map( function () {
					return $( this ).data( 'field-id' );
				} ).get();
				state.fields.sort( function ( a, b ) {
					return order.indexOf( a.id ) - order.indexOf( b.id );
				} );
			},
		} );
	}

	function previewControl( field ) {
		switch ( field.type ) {
			case 'textarea':
				return '<textarea disabled rows="2" placeholder="' + escapeHtml( field.placeholder ) + '"></textarea>';
			case 'dropdown':
				return '<select disabled><option>' + ( field.choices || [] ).map( escapeHtml ).join( '</option><option>' ) + '</option></select>';
			case 'radio':
			case 'checkbox':
				return ( field.choices || [] ).map( function ( c ) {
					return '<label class="qf-inline-choice"><input type="' + field.type + '" disabled> ' + escapeHtml( c ) + '</label>';
				} ).join( '' );
			case 'file':
				return '<input type="file" disabled>';
			case 'hidden':
				return '<em class="qf-hint">Hidden field — not shown to visitors.</em>';
			case 'html':
				return '<div class="qf-html-preview">' + field.content + '</div>';
			case 'date':
				return '<input type="date" disabled>';
			case 'time':
				return '<input type="time" disabled>';
			case 'number':
				return '<input type="number" disabled placeholder="' + escapeHtml( field.placeholder ) + '">';
			case 'phone':
				return '<input type="tel" disabled placeholder="' + escapeHtml( field.placeholder || '(555) 555-5555' ) + '">';
			case 'email':
				return '<input type="email" disabled placeholder="' + escapeHtml( field.placeholder ) + '">';
			default:
				return '<input type="text" disabled placeholder="' + escapeHtml( field.placeholder ) + '">';
		}
	}

	/* ---------------- Inspector (right panel) ---------------- */

	function renderInspector() {
		var $panel = $( '#qf-field-settings' ).empty();

		if ( 'settings' === state.mode ) {
			renderFormSettingsPanel( $panel );
			return;
		}

		var field = state.fields.find( function ( f ) {
			return f.id === state.selectedFieldId;
		} );

		if ( ! field ) {
			$panel.append( '<p class="qf-hint">Select a field to edit its settings, or click "Form Settings" above for form-level options.</p>' );
			return;
		}

		var $form = $( '<div class="qf-inspector-form"></div>' );

		$form.append( inspectorRow( 'Label', textInput( field, 'label' ) ) );

		if ( 'html' === field.type ) {
			$form.append( inspectorRow( 'Content (HTML allowed)', textareaInput( field, 'content' ) ) );
		} else if ( 'hidden' === field.type ) {
			$form.append( inspectorRow( 'Default Value', textInput( field, 'default' ) ) );
		} else {
			if ( [ 'text', 'textarea', 'number', 'phone', 'email' ].indexOf( field.type ) !== -1 ) {
				$form.append( inspectorRow( 'Placeholder', textInput( field, 'placeholder' ) ) );
			}
			if ( 'number' === field.type ) {
				$form.append( inspectorRow( 'Min', textInput( field, 'min' ) ) );
				$form.append( inspectorRow( 'Max', textInput( field, 'max' ) ) );
			}
			if ( cfg.choiceTypes.indexOf( field.type ) !== -1 ) {
				$form.append( inspectorRow( 'Choices', choicesEditor( field ) ) );
			}
			$form.append( inspectorRow( '', requiredToggle( field ) ) );
		}

		$panel.append( $form );
	}

	function inspectorRow( label, $control ) {
		var $row = $( '<div class="qf-inspector-row"></div>' );
		if ( label ) {
			$row.append( '<label>' + escapeHtml( label ) + '</label>' );
		}
		$row.append( $control );
		return $row;
	}

	function textInput( field, prop ) {
		var $input = $( '<input type="text" class="widefat">' ).val( field[ prop ] || '' );
		$input.on( 'input', function () {
			field[ prop ] = $input.val();
			renderCanvas();
		} );
		return $input;
	}

	function textareaInput( field, prop ) {
		var $input = $( '<textarea class="widefat" rows="4"></textarea>' ).val( field[ prop ] || '' );
		$input.on( 'input', function () {
			field[ prop ] = $input.val();
			renderCanvas();
		} );
		return $input;
	}

	function requiredToggle( field ) {
		var $label = $( '<label class="qf-checkbox-label"></label>' );
		var $cb = $( '<input type="checkbox">' ).prop( 'checked', !! field.required );
		$cb.on( 'change', function () {
			field.required = $cb.is( ':checked' );
			renderCanvas();
		} );
		$label.append( $cb ).append( ' Required field' );
		return $label;
	}

	function choicesEditor( field ) {
		var $wrap = $( '<div class="qf-choices-editor"></div>' );

		function redraw() {
			$wrap.empty();
			( field.choices || [] ).forEach( function ( choice, idx ) {
				var $row = $( '<div class="qf-choice-row"></div>' );
				var $input = $( '<input type="text" class="widefat">' ).val( choice );
				$input.on( 'input', function () {
					field.choices[ idx ] = $input.val();
					renderCanvas();
				} );
				var $remove = $( '<button type="button" class="qf-choice-remove">&times;</button>' );
				$remove.on( 'click', function () {
					field.choices.splice( idx, 1 );
					redraw();
					renderCanvas();
				} );
				$row.append( $input ).append( $remove );
				$wrap.append( $row );
			} );

			var $add = $( '<button type="button" class="button button-small">+ Add Choice</button>' );
			$add.on( 'click', function () {
				field.choices = field.choices || [];
				field.choices.push( cfg.i18n.newChoice + ' ' + ( field.choices.length + 1 ) );
				redraw();
				renderCanvas();
			} );
			$wrap.append( $add );
		}

		redraw();
		return $wrap;
	}

	function renderFormSettingsPanel( $panel ) {
		state.settings = state.settings || {};
		var s = state.settings;
		var $form = $( '<div class="qf-inspector-form"></div>' );

		$form.append( inspectorRow( 'Submit Button Text', settingInput( 'submit_label', s.submit_label || 'Submit' ) ) );
		$form.append( inspectorRow( 'Success Message', settingInput( 'success_message', s.success_message || 'Thanks! Your submission was received.' ) ) );
		$form.append( '<hr>' );
		$form.append( inspectorRow( 'Notify Email (blank = admin email)', settingInput( 'notify_email', s.notify_email || '' ) ) );
		$form.append( inspectorRow( 'Notification Subject', settingInput( 'notify_subject', s.notify_subject || '' ) ) );
		$form.append( '<hr>' );

		var $confirmToggle = $( '<label class="qf-checkbox-label"></label>' );
		var $confirmCb = $( '<input type="checkbox">' ).prop( 'checked', !! s.confirmation_enabled );
		$confirmCb.on( 'change', function () {
			s.confirmation_enabled = $confirmCb.is( ':checked' );
		} );
		$confirmToggle.append( $confirmCb ).append( ' Send a confirmation email to the submitter' );
		$form.append( inspectorRow( '', $confirmToggle ) );

		var emailFields = state.fields.filter( function ( f ) {
			return 'email' === f.type;
		} );
		var $select = $( '<select class="widefat"></select>' );
		$select.append( '<option value="">— choose email field —</option>' );
		emailFields.forEach( function ( f ) {
			$select.append( '<option value="' + f.id + '">' + escapeHtml( f.label ) + '</option>' );
		} );
		$select.val( s.confirmation_email_field || '' );
		$select.on( 'change', function () {
			s.confirmation_email_field = $select.val();
		} );
		$form.append( inspectorRow( 'Which field holds their email?', $select ) );
		$form.append( inspectorRow( 'Confirmation Subject', settingInput( 'confirmation_subject', s.confirmation_subject || '' ) ) );
		$form.append( inspectorRow( 'Confirmation Message', settingTextarea( 'confirmation_message', s.confirmation_message || '' ) ) );

		$panel.append( $form );
	}

	function settingInput( key, value ) {
		var $input = $( '<input type="text" class="widefat">' ).val( value );
		$input.on( 'input', function () {
			state.settings[ key ] = $input.val();
		} );
		return $input;
	}

	function settingTextarea( key, value ) {
		var $input = $( '<textarea class="widefat" rows="3"></textarea>' ).val( value );
		$input.on( 'input', function () {
			state.settings[ key ] = $input.val();
		} );
		return $input;
	}

	/* ---------------- Save ---------------- */

	function saveForm() {
		var $status = $( '#qf-save-status' );
		$status.text( 'Saving…' ).removeClass( 'qf-error' );

		$.ajax( {
			url: cfg.ajaxUrl,
			method: 'POST',
			data: {
				action: 'petalforms_save_form',
				nonce: cfg.nonce,
				form_id: state.formId,
				title: state.title,
				fields: JSON.stringify( state.fields ),
				settings: JSON.stringify( state.settings ),
			},
		} ).done( function ( res ) {
			if ( res.success ) {
				state.formId = res.data.form_id;
				$status.text( cfg.i18n.saved );
				window.history.replaceState( {}, '', cfg.listUrl.replace( 'page=petalforms', 'page=petalforms-builder' ) + '&form_id=' + state.formId );
				setTimeout( function () {
					$status.text( '' );
				}, 2500 );
			} else {
				$status.text( cfg.i18n.saveError ).addClass( 'qf-error' );
			}
		} ).fail( function () {
			$status.text( cfg.i18n.saveError ).addClass( 'qf-error' );
		} );
	}

	/* ---------------- Init ---------------- */

	function bindHeader() {
		$( '#qf-form-title' ).on( 'input', function () {
			state.title = $( this ).val();
		} );
		$( '#qf-save-form' ).on( 'click', saveForm );
		$( '#qf-tab-settings-btn' ).on( 'click', function () {
			state.mode = 'settings';
			renderInspector();
		} );
	}

	$( function () {
		if ( cfg.form ) {
			state.title = cfg.form.title || '';
			state.fields = cfg.form.fields || [];
			state.settings = cfg.form.settings || {};
		}

		renderShell();
		bindHeader();
		renderCanvas();
		renderInspector();
	} );
} )( jQuery );
