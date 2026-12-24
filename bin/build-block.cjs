const path = require( 'node:path' );

// npm start watches the development build. npm run build emits production assets.
const development = process.env.npm_lifecycle_event === 'start';
const mode = development ? 'development' : 'production';

process.env.NODE_ENV = mode;

const webpack = require( 'webpack' );
const browsers = require( '@wordpress/browserslist-config' );
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );
const TerserPlugin = require( 'terser-webpack-plugin' );

// Build the block editor entry and its WordPress dependency metadata together.
webpack( {
	mode,
	watch: development && ! process.argv.includes( '--no-watch' ),
	devtool: development ? 'source-map' : false,
	entry: { index: './src/index.js' },
	target: 'browserslist:' + browsers.join( ', ' ),
	output: {
		path: path.resolve( __dirname, '../build' ),
		filename: '[name].js',
	},
	module: {
		rules: [
			{
				test: /\.js$/,
				include: path.resolve( __dirname, '../src' ),
				loader: 'babel-loader',
				options: {
					babelrc: false,
					configFile: false,
					presets: [ require.resolve( '@wordpress/babel-preset-default' ) ],
				},
			},
		],
	},
	optimization: {
		minimizer: [
			// Preserve the WordPress minification settings and translation functions.
			new TerserPlugin( {
				extractComments: false,
				terserOptions: {
					output: { comments: /translators:/i },
					compress: { passes: 2 },
					mangle: { reserved: [ '__', '_n', '_nx', '_x' ] },
				},
			} ),
		],
	},
	plugins: [ new DependencyExtractionWebpackPlugin() ],
}, ( error, stats ) => {
	if ( error ) {
		console.error( error );
		process.exitCode = 1;
		return;
	}

	console.log( stats.toString( { preset: 'minimal', errorDetails: true } ) );
	process.exitCode = stats.hasErrors() ? 1 : 0;
} );
