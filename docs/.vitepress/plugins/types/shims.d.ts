/**
 * Packages the setup examples import that the docs don't install, declared
 * just enough for those examples (probe.ts compiles this with every sample).
 */
declare module '@sveltejs/kit/vite' {
	export function sveltekit(): import('vite').Plugin;
}
