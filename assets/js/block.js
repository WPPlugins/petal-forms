( function ( blocks, element, blockEditor, components, serverSideRender ) {
	var el = element.createElement;
	var forms = ( window.PetalFormsBlockData && window.PetalFormsBlockData.forms ) || [];

	blocks.registerBlockType( 'petal-forms/form', {
		title: 'Petal Forms',
		icon: 'feedback',
		category: 'widgets',
		attributes: {
			formId: { type: 'number', default: 0 },
		},
		edit: function ( props ) {
			var formId = props.attributes.formId;

			var options = [ el( 'option', { value: 0, key: 0 }, '— Select a form —' ) ].concat(
				forms.map( function ( f ) {
					return el( 'option', { value: f.id, key: f.id }, f.title || 'Untitled Form' );
				} )
			);

			return el(
				blockEditor.InspectorControls ? element.Fragment : 'div',
				{},
				el(
					'div',
					{ className: 'petalforms-block-editor', style: { border: '1px dashed #ccc', padding: '16px' } },
					el( 'p', { style: { fontWeight: 600 } }, 'Petal Forms' ),
					el(
						'select',
						{
							value: formId,
							onChange: function ( e ) {
								props.setAttributes( { formId: parseInt( e.target.value, 10 ) } );
							},
						},
						options
					),
					formId
						? el( serverSideRender, { block: 'petal-forms/form', attributes: { formId: formId } } )
						: el( 'p', {}, 'Choose a form to preview it here.' )
				)
			);
		},
		save: function () {
			return null; // Server-rendered via render_callback.
		},
	} );
} )(
	window.wp.blocks,
	window.wp.element,
	window.wp.blockEditor,
	window.wp.components,
	window.wp.serverSideRender
);
