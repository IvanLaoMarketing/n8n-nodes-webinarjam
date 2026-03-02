const { src, dest } = require('gulp');

/**
 * Copies all SVG (and PNG if present) icon files from source folders
 * to the dist/ folder, preserving subfolder structure.
 * Required by n8n to display node icons in the palette.
 */
function buildIcons() {
	return src(['nodes/**/*.svg', 'nodes/**/*.png', 'credentials/**/*.svg'], { base: '.' }).pipe(
		dest('dist'),
	);
}

exports['build:icons'] = buildIcons;
