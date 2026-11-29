declare module '*.vue' {
	import type { DefineComponent } from 'vue';

	const component: DefineComponent;
	export default component;
}

/** The installed monaco-editor version (config.ts), for the CDN the editor loads from. */
declare const __MONACO_VERSION__: string;
