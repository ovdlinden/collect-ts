import type * as Monaco from 'monaco-editor';
import { type InjectionKey, inject, nextTick, provide, type Ref, shallowRef } from 'vue';
import { followSiteTheme, loadMonaco, monacoTheme } from './monaco.ts';

export interface EditorMetrics {
	fontSize: number;
	lineHeight: number;
}

export interface SharedMonacoContext {
	/** Moves the one editor into `mount`, loaded with `code`; `owner` identifies the block. */
	activate: (
		owner: object,
		mount: () => HTMLElement | undefined,
		code: string,
		metrics: EditorMetrics,
		onChange: (code: string) => void,
	) => Promise<void>;
	release: (owner: object) => void;
	activeOwner: Ref<object | null>;
}

const KEY: InjectionKey<SharedMonacoContext> = Symbol('shared-monaco');

/**
 * Provides a single Monaco editor that live code blocks borrow one at a time.
 * Call once in the theme's setup().
 */
export function provideSharedMonaco(): SharedMonacoContext {
	let editor: Monaco.editor.IStandaloneCodeEditor | null = null;
	let mountEl: HTMLElement | null = null;
	let onChange: ((code: string) => void) | null = null;
	const activeOwner = shallowRef<object | null>(null);

	// The editor moves between blocks, so it is sized against the block it is in
	// (automaticLayout would keep watching the block it was created in)
	let observedWidth = 0;
	const resizeObserver =
		typeof ResizeObserver === 'undefined'
			? null
			: new ResizeObserver(([entry]) => {
					// Only width changes matter; fitToContent() sets the height itself
					if (entry && entry.contentRect.width !== observedWidth) {
						observedWidth = entry.contentRect.width;
						fitToContent();
					}
				});

	function fitToContent(): void {
		if (!editor || !mountEl) return;
		const width = mountEl.clientWidth - Number.parseFloat(getComputedStyle(mountEl).paddingLeft);
		editor.layout({ width, height: editor.getContentHeight() });
		const height = editor.getContentHeight();
		mountEl.style.height = `${height}px`;
		editor.layout({ width, height });
	}

	function createEditor(monaco: typeof Monaco, mount: HTMLElement, code: string) {
		const created = monaco.editor.create(mount, {
			model: monaco.editor.createModel(code, 'typescript', monaco.Uri.parse('file:///docs-example.ts')),
			theme: monacoTheme(),
			fontFamily: '"Geist Mono Variable", ui-monospace, "SF Mono", Menlo, monospace',
			minimap: { enabled: false },
			// Lines up with the static block it replaces: no numbers, the same left padding
			lineNumbers: 'off',
			lineDecorationsWidth: 18,
			glyphMargin: false,
			folding: false,
			scrollBeyondLastLine: false,
			scrollbar: { vertical: 'hidden', horizontal: 'hidden', alwaysConsumeMouseWheel: false },
			overviewRulerLanes: 0,
			overviewRulerBorder: false,
			hideCursorInOverviewRuler: true,
			renderLineHighlight: 'none',
			padding: { top: 14, bottom: 0 },
			wordWrap: 'on',
			tabSize: 2,
			fixedOverflowWidgets: true,
			bracketPairColorization: { enabled: false },
			guides: { indentation: false },
			matchBrackets: 'never',
			stickyScroll: { enabled: false },
			// Only TypeScript's own suggestions, not every word in the snippet
			wordBasedSuggestions: 'off',
		});

		created.onDidChangeModelContent(() => onChange?.(created.getValue()));
		created.onDidContentSizeChange(fitToContent);
		followSiteTheme(monaco);

		return created;
	}

	async function activate(
		owner: object,
		mount: () => HTMLElement | undefined,
		code: string,
		metrics: EditorMetrics,
		handler: (code: string) => void,
	): Promise<void> {
		const monaco = await loadMonaco();

		// Detach the previous block before setValue, so its handler never sees this code
		onChange = null;
		activeOwner.value = owner;
		// Let the block show its editor slot before Monaco measures and focuses it
		await nextTick();
		const el = mount();
		if (!el || activeOwner.value !== owner) return;
		mountEl = el;
		resizeObserver?.disconnect();
		resizeObserver?.observe(el);

		if (editor) {
			el.replaceChildren(editor.getDomNode() as HTMLElement);
			editor.setValue(code);
		} else {
			editor = createEditor(monaco, el, code);
		}

		editor.updateOptions(metrics);
		fitToContent();
		editor.setPosition(editor.getModel()?.getFullModelRange().getEndPosition() ?? { lineNumber: 1, column: 1 });
		editor.focus();
		onChange = handler;
	}

	function release(owner: object): void {
		if (activeOwner.value !== owner) return;
		activeOwner.value = null;
		onChange = null;
		mountEl = null;
		resizeObserver?.disconnect();
	}

	const context: SharedMonacoContext = { activate, release, activeOwner };
	provide(KEY, context);
	return context;
}

export function useSharedMonaco(): SharedMonacoContext {
	const context = inject(KEY);
	if (!context) throw new Error('useSharedMonaco() needs provideSharedMonaco() in the theme setup');
	return context;
}
