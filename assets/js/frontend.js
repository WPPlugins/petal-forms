( function () {
	'use strict';

	function onReady( fn ) {
		if ( document.readyState !== 'loading' ) {
			fn();
		} else {
			document.addEventListener( 'DOMContentLoaded', fn );
		}
	}

	function clearErrors( form ) {
		form.querySelectorAll( '.petalforms-field-error' ).forEach( function ( el ) {
			el.textContent = '';
		} );
		form.querySelectorAll( '.petalforms-field.has-error' ).forEach( function ( el ) {
			el.classList.remove( 'has-error' );
		} );
		var msg = form.querySelector( '.petalforms-message' );
		msg.style.display = 'none';
		msg.textContent = '';
		msg.className = 'petalforms-message';
	}

	function showFieldErrors( form, errors ) {
		Object.keys( errors ).forEach( function ( fieldId ) {
			var wrap = form.querySelector( '.petalforms-field[data-field-id="' + fieldId + '"]' );
			if ( wrap ) {
				wrap.classList.add( 'has-error' );
				var errEl = wrap.querySelector( '.petalforms-field-error' );
				if ( errEl ) {
					errEl.textContent = errors[ fieldId ];
				}
			}
		} );
	}

	function submitForm( form, formData, submitBtn, originalLabel ) {
		formData.append( 'action', 'petalforms_submit' );

		return fetch( PetalFormsFrontend.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		} )
			.then( function ( res ) {
				return res.json();
			} )
			.then( function ( json ) {
				var msg = form.querySelector( '.petalforms-message' );
				if ( json.success ) {
					msg.textContent = json.data.message;
					msg.classList.add( 'petalforms-success' );
					msg.style.display = 'block';
					form.reset();
					if ( window.grecaptcha ) {
						try {
							window.grecaptcha.reset();
						} catch ( err ) {
							/* no-op */
						}
					}
				} else {
					if ( json.data && json.data.errors ) {
						showFieldErrors( form, json.data.errors );
					}
					msg.textContent = ( json.data && json.data.message ) || 'Please fix the errors below.';
					msg.classList.add( 'petalforms-error' );
					msg.style.display = 'block';
				}
			} )
			.catch( function () {
				var msg = form.querySelector( '.petalforms-message' );
				msg.textContent = 'Something went wrong. Please try again.';
				msg.classList.add( 'petalforms-error' );
				msg.style.display = 'block';
			} )
			.finally( function () {
				submitBtn.disabled = false;
				submitBtn.textContent = originalLabel;
			} );
	}

	function handleSubmit( e ) {
		e.preventDefault();
		var form = e.target;
		clearErrors( form );

		var submitBtn = form.querySelector( '.petalforms-submit-btn' );
		submitBtn.disabled = true;
		var originalLabel = submitBtn.textContent;
		submitBtn.textContent = '…';

		var formData = new FormData( form );

		if ( '1' === form.dataset.hasStripe && window.petalformsProcessStripePayment ) {
			window.petalformsProcessStripePayment( form, formData )
				.then( function () {
					return submitForm( form, formData, submitBtn, originalLabel );
				} )
				.catch( function ( errorMessage ) {
					var errEl = form.querySelector( '.petalforms-stripe-errors' );
					if ( errEl ) {
						errEl.textContent = typeof errorMessage === 'string' ? errorMessage : 'Payment failed. Please try again.';
					}
					submitBtn.disabled = false;
					submitBtn.textContent = originalLabel;
				} );
			return;
		}

		submitForm( form, formData, submitBtn, originalLabel );
	}

	onReady( function () {
		document.querySelectorAll( 'form.petalforms-form' ).forEach( function ( form ) {
			form.addEventListener( 'submit', handleSubmit );
		} );
	} );
} )();
