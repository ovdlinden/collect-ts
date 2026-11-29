import type * as Monaco from 'monaco-editor';
import { relayDark, relayLight } from '../shiki.ts';

type Highlighter = Awaited<ReturnType<typeof import('shiki/core').createHighlighterCore>>;

let loading: Promise<typeof Monaco> | null = null;
let highlighter: Highlighter | null = null;

/** The Monaco theme that matches the site's current color mode. */
export function monacoTheme(): string {
	return document.documentElement.classList.contains('dark') ? 'relay-dark' : 'relay-light';
}

/** Keeps Monaco's theme in step with the site's light/dark toggle. */
export function followSiteTheme(monaco: typeof Monaco): MutationObserver {
	const observer = new MutationObserver(() => monaco.editor.setTheme(monacoTheme()));
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	return observer;
}

/**
 * Loads Monaco once for the whole site: TypeScript with collect-ts's own types,
 * highlighted by Shiki with the same Relay themes as the static code blocks.
 */
export function loadMonaco(): Promise<typeof Monaco> {
	loading ??= setup();
	return loading;
}

async function setup(): Promise<typeof Monaco> {
	const [
		{ default: loader },
		{ libFiles, globalsFile },
		{ createHighlighterCore },
		{ createJavaScriptRegexEngine },
		{ shikiToMonaco, textmateThemeToMonacoTheme },
	] = await Promise.all([
		import('@monaco-editor/loader'),
		import('../components/Playground/libTypes.ts'),
		import('shiki/core'),
		import('shiki/engine/javascript'),
		import('@shikijs/monaco'),
	]);

	loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${__MONACO_VERSION__}/min/vs` } });
	const [monaco, shiki] = await Promise.all([
		loader.init(),
		createHighlighterCore({
			themes: [relayLight, relayDark],
			langs: [import('@shikijs/langs/typescript')],
			engine: createJavaScriptRegexEngine(),
		}),
	]);

	const ts = monaco.languages.typescript;
	ts.typescriptDefaults.setCompilerOptions({
		target: ts.ScriptTarget.ESNext,
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.NodeJs,
		allowNonTsExtensions: true,
		noEmit: true,
		strict: false,
		esModuleInterop: true,
		skipLibCheck: true,
		allowJs: true,
		// Snippets are REPL-style: unused values and bare expressions are expected
		noUnusedLocals: false,
		noUnusedParameters: false,
		allowUnusedLabels: true,
		allowUnreachableCode: true,
	});
	for (const [path, source] of Object.entries(libFiles)) ts.typescriptDefaults.addExtraLib(source, path);
	ts.typescriptDefaults.addExtraLib(globalsFile, 'file:///collect-ts-globals.d.ts');

	shikiToMonaco(shiki, monaco as never);
	// The editor sits on the code block's own background
	for (const id of shiki.getLoadedThemes()) {
		const theme = textmateThemeToMonacoTheme(shiki.getTheme(id));
		monaco.editor.defineTheme(id, {
			...theme,
			colors: {
				...theme.colors,
				'editor.background': '#00000000',
				'editor.lineHighlightBackground': '#00000000',
				// Plain brackets, like the static blocks
				...Object.fromEntries(
					[1, 2, 3, 4, 5, 6].map((n) => [`editorBracketHighlight.foreground${n}`, theme.colors?.['editor.foreground']]),
				),
			},
		} as Monaco.editor.IStandaloneThemeData);
	}
	monaco.editor.setTheme(monacoTheme());

	highlighter = shiki;
	return monaco;
}

/**
 * Highlights code the way VitePress does (both themes as CSS variables) and
 * returns the inner HTML of each line.
 */
export async function highlightLines(code: string): Promise<string[]> {
	await loadMonaco();
	const html =
		highlighter?.codeToHtml(code, {
			lang: 'typescript',
			themes: { light: 'relay-light', dark: 'relay-dark' },
			defaultColor: false,
		}) ?? '';
	return Array.from(html.matchAll(/<span class="line">(.*?)<\/span>(?=\n|<\/code>)/g), (match) => match[1]);
}
