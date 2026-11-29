import { defineConfig } from 'tsdown';

export default defineConfig({
	entry: [
		'src/index.ts',
		'src/core/index.ts',
		'src/fn/index.ts',
		// Every method module is a public subpath (collect-ts/methods/<name>)
		'src/methods/*.ts',
		'src/plugin/index.ts',
		'src/plugin/transform.ts',
		'src/plugin/webpack-loader.ts',
	],
	format: 'esm',
	platform: 'neutral',
	// The plugin entry runs in Node; keep built-ins as imports
	deps: { neverBundle: [/^node:/] },
	target: 'es2022',
	// Mirror src/ so every module stays individually tree-shakeable
	unbundle: true,
	// Declarations come from oxc, enabled by isolatedDeclarations in tsconfig.json
	dts: true,
	sourcemap: true,
	minify: true,
	clean: true,
	outDir: 'dist',
});
