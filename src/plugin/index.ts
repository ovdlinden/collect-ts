/**
 * Unplugin for tree-shakeable Collection imports.
 *
 * Automatically transforms:
 *   import { collect } from 'collect-ts';
 *   collect(users).filter().map();
 *
 * Into tree-shakeable imports that only include used methods.
 *
 * @example Vite
 * ```ts
 * import { vite as collectionPlugin } from 'collect-ts/plugin';
 * export default { plugins: [collectionPlugin()] };
 * ```
 *
 * @example Webpack
 * ```js
 * import { webpack as collectionPlugin } from 'collect-ts/plugin';
 * export default { plugins: [collectionPlugin()] };
 * ```
 *
 * @example Rollup
 * ```js
 * import { rollup as collectionPlugin } from 'collect-ts/plugin';
 * export default { plugins: [collectionPlugin()] };
 * ```
 */

import { fileURLToPath } from 'node:url';
import { shouldTransform, type TransformOptions, transform } from './transform.ts';

export interface PluginOptions extends TransformOptions {
	/** File patterns to include (default: /\.[jt]sx?$/) */
	include?: RegExp | string | (RegExp | string)[];
	/** File patterns to exclude (default: /node_modules/) */
	exclude?: RegExp | string | (RegExp | string)[];
	/** Enable debug logging */
	debug?: boolean;
}

type TransformHookResult = { code: string; map?: unknown } | null;

type Pattern = RegExp | string | (RegExp | string)[];

function matches(id: string, pattern: Pattern): boolean {
	return (Array.isArray(pattern) ? pattern : [pattern]).some((p) =>
		typeof p === 'string' ? id.includes(p) : p.test(id),
	);
}

/** Bundler-agnostic plugin returned by {@link createPlugin}. */
export interface CollectTsPlugin {
	name: string;
	transformInclude(id: string): boolean;
	transform(code: string, id: string): TransformHookResult;
}

/** Plugin shape shared by Vite and Rollup. */
export interface TransformPlugin {
	name: string;
	transform(code: string, id: string): TransformHookResult;
}

/** Minimal webpack compiler surface the plugin touches. */
export interface WebpackCompilerLike {
	options: { module: { rules: unknown[] } };
}

export interface WebpackPlugin {
	apply(compiler: WebpackCompilerLike): void;
}

/** Minimal esbuild build surface the plugin touches. */
export interface EsbuildBuildLike {
	onLoad: (
		opts: { filter: RegExp; namespace?: string },
		cb: (args: { path: string }) => Promise<{ contents: string; loader: string } | undefined>,
	) => void;
}

export interface EsbuildPlugin {
	name: string;
	setup(build: EsbuildBuildLike): void;
}

/**
 * Create the collection tree-shake plugin for any bundler.
 * Uses the unplugin pattern for cross-bundler compatibility.
 */
export function createPlugin(options: PluginOptions = {}): CollectTsPlugin {
	const { debug = false, include, exclude, ...transformOptions } = options;

	return {
		name: 'collect-ts-treeshake',

		transformInclude(id: string): boolean {
			if (exclude && matches(id, exclude)) return false;
			if (include) return matches(id, include);
			return shouldTransform(id);
		},

		transform(code: string, id: string): { code: string; map?: unknown } | null {
			const result = transform(code, transformOptions);

			if (result && debug) {
				console.log(`[collect-ts] Transformed ${id}`);
				console.log(`  Methods: ${result.usedMethods.join(', ')}`);
			}

			return result;
		},
	};
}

// Vite plugin
export function vite(options: PluginOptions = {}): TransformPlugin {
	const plugin = createPlugin(options);
	return {
		name: plugin.name,
		transform(code: string, id: string) {
			if (!plugin.transformInclude(id)) return null;
			return plugin.transform(code, id);
		},
	};
}

// Rollup plugin
export function rollup(options: PluginOptions = {}): TransformPlugin {
	const plugin = createPlugin(options);
	return {
		name: plugin.name,
		transform(code: string, id: string) {
			if (!plugin.transformInclude(id)) return null;
			return plugin.transform(code, id);
		},
	};
}

/** The options the webpack loader needs: plain data, no functions. */
function transformOptionsOf({ packageName, sourcemap }: PluginOptions): TransformOptions {
	return { packageName, sourcemap };
}

// Webpack plugin (loader-based)
export function webpack(options: PluginOptions = {}): WebpackPlugin {
	return {
		apply(compiler: WebpackCompilerLike) {
			compiler.options.module.rules.push({
				test: /\.[jt]sx?$/,
				exclude: /node_modules/,
				use: [
					{
						loader: fileURLToPath(new URL('./webpack-loader.js', import.meta.url)),
						options: transformOptionsOf(options),
					},
				],
			});
		},
	};
}

// esbuild plugin
export function esbuild(options: PluginOptions = {}): EsbuildPlugin {
	const plugin = createPlugin(options);

	return {
		name: plugin.name,
		setup(build: EsbuildBuildLike) {
			build.onLoad({ filter: /\.[jt]sx?$/ }, async (args: { path: string }) => {
				if (args.path.includes('node_modules')) return undefined;

				const fs = await import('node:fs/promises');
				const code = await fs.readFile(args.path, 'utf8');
				const result = plugin.transform(code, args.path);

				if (result) {
					return {
						contents: result.code,
						loader: args.path.endsWith('.ts') || args.path.endsWith('.tsx') ? 'ts' : 'js',
					};
				}
				return undefined;
			});
		},
	};
}

// Re-export transform utilities
export { shouldTransform, type TransformOptions, type TransformResult, transform } from './transform.ts';
