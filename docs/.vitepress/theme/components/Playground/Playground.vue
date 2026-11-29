<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted, nextTick } from 'vue';
import type * as Monaco from 'monaco-editor';
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui';
import { examples, defaultCode, getExamplesByCategory, type Example } from './examples';
import { runSnippet } from './run.ts';
import { followSiteTheme, loadMonaco, monacoTheme } from '../../composables/monaco.ts';

const isWide = ref(false);

onMounted(() => {
	const mq = window.matchMedia('(min-width: 1024px)');
	isWide.value = mq.matches;
	mq.addEventListener('change', (e) => (isWide.value = e.matches));
});

interface OutputEntry {
	name: string;
	type: string;
	value: unknown;
}

const code = ref(defaultCode);
const output = ref<string>('');
const outputEntries = ref<OutputEntry[]>([]);
const typeMap = ref<Map<string, string>>(new Map());
const error = ref<string>('');
const isRunning = ref(false);
const isLoading = ref(true);
const selectedExample = ref<string>(examples[0].name);
const editorRef = ref<HTMLDivElement>();
const executionTime = ref<number | null>(null);
const copied = ref(false);

let monaco: typeof Monaco | null = null;
let themeObserver: MutationObserver | undefined;
let editor: Monaco.editor.IStandaloneCodeEditor | null = null;
let runTimeout: ReturnType<typeof setTimeout> | null = null;

interface NavigationTreeItem {
	text: string;
	kind: string;
	spans: Array<{ start: number; length: number }>;
	childItems?: NavigationTreeItem[];
}

/**
 * Recursively find all variable declarations in the navigation tree.
 * Returns items with kind 'const', 'let', or 'var'.
 */
function findVariablesInTree(item: NavigationTreeItem): Array<{ name: string; position: number }> {
	const results: Array<{ name: string; position: number }> = [];

	// Variable kinds: 'const', 'let', 'var', 'property' (for destructuring)
	const variableKinds = new Set(['const', 'let', 'var']);
	if (variableKinds.has(item.kind) && item.spans.length > 0) {
		results.push({
			name: item.text,
			position: item.spans[0].start,
		});
	}

	// Recurse into children
	if (item.childItems) {
		for (const child of item.childItems) {
			results.push(...findVariablesInTree(child));
		}
	}

	return results;
}

/**
 * Extract type information for variables from Monaco's TypeScript service.
 * Uses getNavigationTree for robust AST-based symbol discovery.
 * Returns a Map of variable name → type string for pairing with runtime values.
 */
async function extractTypeInfo(): Promise<Map<string, string>> {
	const typeMap = new Map<string, string>();
	if (!monaco || !editor) return typeMap;

	const model = editor.getModel();
	if (!model) return typeMap;

	try {
		const worker = await monaco.languages.typescript.getTypeScriptWorker();
		const client = await worker(model.uri);

		// Use navigation tree for AST-based symbol discovery
		const navTree: NavigationTreeItem = await (client as any).getNavigationTree(model.uri.toString());
		if (!navTree) return typeMap;

		// Find all variables in the tree
		const variables = findVariablesInTree(navTree);

		// Get type info for each variable using its AST position
		for (const { name, position } of variables) {
			const info = await client.getQuickInfoAtPosition(model.uri.toString(), position);

			if (info?.displayParts) {
				const typeStr = info.displayParts.map((p: any) => p.text).join('');
				// Clean up the type string: remove "const varName: " prefix
				const cleanType = typeStr.replace(/^(const|let|var)\s+\w+:\s*/, '');
				if (cleanType && !cleanType.includes('any')) {
					typeMap.set(name, cleanType);
				}
			}
		}

		return typeMap;
	} catch (e) {
		console.error('Failed to extract types:', e);
		return typeMap;
	}
}

interface TypeErrorInfo {
	line: number;
	column: number;
	message: string;
}

/**
 * Extract TypeScript errors from Monaco's diagnostics.
 */
async function extractTypeErrors(): Promise<TypeErrorInfo[]> {
	if (!monaco || !editor) return [];

	const model = editor.getModel();
	if (!model) return [];

	try {
		const worker = await monaco.languages.typescript.getTypeScriptWorker();
		const client = await worker(model.uri);

		const [syntactic, semantic] = await Promise.all([
			client.getSyntacticDiagnostics(model.uri.toString()),
			client.getSemanticDiagnostics(model.uri.toString()),
		]);

		// Filter to only show actual errors (category 1 = Error), not warnings/suggestions
		// DiagnosticCategory: 0 = Warning, 1 = Error, 2 = Suggestion, 3 = Message
		const allDiagnostics = [...syntactic, ...semantic].filter((d: any) => d.category === 1);

		return allDiagnostics.map((d: any) => {
			const pos = model.getPositionAt(d.start);
			return {
				line: pos.lineNumber,
				column: pos.column,
				message: typeof d.messageText === 'string' ? d.messageText : d.messageText.messageText,
			};
		});
	} catch (e) {
		console.error('Failed to extract type errors:', e);
		return [];
	}
}

const typeErrors = ref<TypeErrorInfo[]>([]);

const examplesByCategory = computed(() => getExamplesByCategory());

onMounted(async () => {
	const hash = window.location.hash.slice(1);
	if (hash) {
		try {
			code.value = decodeURIComponent(atob(hash));
			selectedExample.value = '';
		} catch {
			// Invalid hash
		}
	}
	await nextTick();
	await initMonaco();
	runCode();
});

onUnmounted(() => {
	themeObserver?.disconnect();
	editor?.getModel()?.dispose();
	editor?.dispose();
});

async function initMonaco() {
	if (!editorRef.value) return;

	try {
		monaco = await loadMonaco();

		// Enable diagnostics for IntelliSense
		monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
			noSemanticValidation: false,
			noSyntaxValidation: false,
		});

		// Create a model with a .ts URI so TypeScript recognizes type syntax
		const modelUri = monaco.Uri.parse('file:///playground.ts');
		const model = monaco.editor.createModel(code.value, 'typescript', modelUri);

		// Create editor with the TypeScript model
		editor = monaco.editor.create(editorRef.value, {
			model,
			theme: monacoTheme(),
			minimap: { enabled: false },
			fontSize: 14,
			lineHeight: 24,
			fontFamily: '"Geist Mono Variable", ui-monospace, "SF Mono", Menlo, monospace',
			fontLigatures: false,
			lineNumbers: 'on',
			scrollBeyondLastLine: false,
			automaticLayout: true,
			tabSize: 2,
			padding: { top: 20, bottom: 20 },
			wordWrap: 'on',
			quickSuggestions: true,
			suggestOnTriggerCharacters: true,
			wordBasedSuggestions: 'off',
			parameterHints: { enabled: true },
			hover: { enabled: true },
			folding: false,
			renderLineHighlight: 'none',
			cursorBlinking: 'smooth',
			smoothScrolling: true,
			lineNumbersMinChars: 3,
			glyphMargin: true,
			lineDecorationsWidth: 16,
			overviewRulerBorder: false,
			scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
			fixedOverflowWidgets: true,
		});

		editor.onDidChangeModelContent(() => {
			code.value = editor?.getValue() ?? '';
			debouncedRun();
		});

		themeObserver = followSiteTheme(monaco);

		isLoading.value = false;
	} catch (e) {
		console.error('Failed to load Monaco:', e);
		error.value = 'Failed to load editor. Please refresh the page.';
		isLoading.value = false;
	}
}

function debouncedRun() {
	if (runTimeout) clearTimeout(runTimeout);
	runTimeout = setTimeout(runCode, 150);
}

async function runCode() {
	if (isLoading.value) return;

	isRunning.value = true;
	error.value = '';
	output.value = '';
	outputEntries.value = [];
	typeMap.value = new Map();
	typeErrors.value = [];
	executionTime.value = null;

	const startTime = performance.now();

	// Extract type information and errors from Monaco's TypeScript service
	const [types, errors] = await Promise.all([extractTypeInfo(), extractTypeErrors()]);
	typeMap.value = types;
	typeErrors.value = errors;

	try {
		const logs: string[] = [];
		const originalLog = console.log;
		console.log = (...args) => logs.push(args.map((a) => formatValue(a)).join(' '));

		try {
			const result = runSnippet(code.value);
			console.log = originalLog;

			// Build structured output entries
			const entries = buildOutputEntries(result, types);

			if (entries.length > 0) {
				outputEntries.value = entries;
				// Also store console.log output separately
				if (logs.length > 0) {
					output.value = logs.join('\n');
				}
			} else {
				// Fallback to plain text for non-object results
				let outputStr = logs.length > 0 ? logs.join('\n') + '\n\n' : '';
				outputStr += formatValue(result);
				output.value = outputStr;
			}
			executionTime.value = Math.round((performance.now() - startTime) * 10) / 10;
		} catch (e: any) {
			console.log = originalLog;
			if (e.message === 'dd() called' && logs.length > 0) {
				output.value = 'dd() output:\n\n' + logs.join('\n');
			} else if (logs.length > 0) {
				output.value = logs.join('\n');
				error.value = e.message || String(e);
			} else {
				error.value = e.message || String(e);
			}
		}
	} catch (e: any) {
		error.value = e.message || String(e);
	} finally {
		isRunning.value = false;
	}
}

/**
 * Build structured output entries from result and type map.
 * If the result is an object with keys matching typed variables, create an entry for each.
 */
function buildOutputEntries(result: any, types: Map<string, string>): OutputEntry[] {
	if (result && typeof result === 'object' && !Array.isArray(result)) {
		const keys = Object.keys(result);
		const hasTypedKeys = keys.some((k) => types.has(k));

		if (hasTypedKeys) {
			return keys.map((key) => ({
				name: key,
				type: types.get(key) || '',
				value: result[key],
			}));
		}
	}
	return [];
}

/**
 * Highlight a JSON value with CSS classes for syntax coloring.
 */
function highlightJson(value: unknown, indent = 0): string {
	if (value === undefined) return '<span class="json-undefined">undefined</span>';
	if (value === null) return '<span class="json-null">null</span>';
	if (typeof value === 'boolean') return `<span class="json-boolean">${value}</span>`;
	if (typeof value === 'number') return `<span class="json-number">${value}</span>`;
	if (typeof value === 'string') {
		const escaped = escapeHtml(JSON.stringify(value));
		return `<span class="json-string">${escaped}</span>`;
	}

	if (Array.isArray(value)) {
		if (value.length === 0) return '<span class="json-bracket">[]</span>';
		const items = value.map((v) => highlightJson(v, indent + 2));
		const compact = items.join(', ');
		if (compact.replace(/<[^>]*>/g, '').length < 60 && !compact.includes('\n')) {
			return `<span class="json-bracket">[</span>${items.join('<span class="json-comma">, </span>')}<span class="json-bracket">]</span>`;
		}
		const pad = ' '.repeat(indent + 2);
		const innerPad = ' '.repeat(indent);
		return `<span class="json-bracket">[</span>\n${items.map((i) => pad + i).join('<span class="json-comma">,</span>\n')}\n${innerPad}<span class="json-bracket">]</span>`;
	}

	if (typeof value === 'object') {
		const entries = Object.entries(value);
		if (entries.length === 0) return '<span class="json-bracket">{}</span>';
		const items = entries.map(([k, v]) => {
			const keyHtml = `<span class="json-key">${escapeHtml(k)}</span>`;
			return `${keyHtml}<span class="json-colon">: </span>${highlightJson(v, indent + 2)}`;
		});
		const compact = items.join(', ').replace(/<[^>]*>/g, '');
		if (compact.length < 60 && !items.some((i) => i.includes('\n'))) {
			return `<span class="json-bracket">{</span> ${items.join('<span class="json-comma">, </span>')} <span class="json-bracket">}</span>`;
		}
		const pad = ' '.repeat(indent + 2);
		const innerPad = ' '.repeat(indent);
		return `<span class="json-bracket">{</span>\n${items.map((i) => pad + i).join('<span class="json-comma">,</span>\n')}\n${innerPad}<span class="json-bracket">}</span>`;
	}

	return escapeHtml(String(value));
}

function escapeHtml(str: string): string {
	return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatValue(value: any, indent = 0): string {
	if (value === undefined) return 'undefined';
	if (value === null) return 'null';
	if (typeof value === 'string') return JSON.stringify(value);
	if (typeof value === 'number' || typeof value === 'boolean') return String(value);
	if (Array.isArray(value)) {
		if (value.length === 0) return '[]';
		const items = value.map((v) => formatValue(v, indent + 2));
		if (items.join(', ').length < 60 && !items.some((i) => i.includes('\n'))) {
			return `[${items.join(', ')}]`;
		}
		const pad = ' '.repeat(indent + 2);
		return `[\n${items.map((i) => pad + i).join(',\n')}\n${' '.repeat(indent)}]`;
	}
	if (typeof value === 'object') {
		const entries = Object.entries(value);
		if (entries.length === 0) return '{}';
		const items = entries.map(([k, v]) => `${k}: ${formatValue(v, indent + 2)}`);
		if (items.join(', ').length < 60 && !items.some((i) => i.includes('\n'))) {
			return `{ ${items.join(', ')} }`;
		}
		const pad = ' '.repeat(indent + 2);
		return `{\n${items.map((i) => pad + i).join(',\n')}\n${' '.repeat(indent)}}`;
	}
	return String(value);
}

function selectExample(example: Example) {
	selectedExample.value = example.name;
	code.value = example.code;
	editor?.setValue(example.code);
	history.replaceState(null, '', window.location.pathname);
	runCode();
}

function copyOutput() {
	navigator.clipboard.writeText(output.value || error.value);
	copied.value = true;
	setTimeout(() => (copied.value = false), 2000);
}
</script>

<template>
	<ClientOnly>
		<div class="ct-playground flex flex-col h-[calc(100dvh-var(--ct-header)-9rem)] min-h-[32rem] ct-panel overflow-hidden">
			<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
				<label class="flex items-center gap-2.5 text-[0.875rem] text-ink-muted">
					<span>Example</span>
					<select
						id="ct-playground-example"
						:value="selectedExample"
						class="ct-select h-8 max-w-[18rem] pl-3 pr-8 rounded-[var(--ct-radius-sm)] bg-surface text-[0.875rem] font-medium text-ink shadow-[inset_0_0_0_1px_var(--ct-line-strong)] cursor-pointer"
						@change="(e) => {
							const ex = examples.find((ex) => ex.name === (e.target as HTMLSelectElement).value);
							if (ex) selectExample(ex);
						}"
					>
						<option value="" disabled>Pick an example</option>
						<optgroup v-for="[category, exs] in examplesByCategory" :key="category" :label="category">
							<option v-for="ex in exs" :key="ex.name" :value="ex.name">{{ ex.name }}</option>
						</optgroup>
					</select>
				</label>
				<p class="m-0 text-[0.8125rem] text-ink-muted">Runs as you type. Everything collect-ts exports is in scope.</p>
			</div>

			<SplitterGroup :direction="isWide ? 'horizontal' : 'vertical'" class="flex-1 min-h-0">
				<SplitterPanel :default-size="58" :min-size="20" class="flex flex-col min-h-0 min-w-0 bg-code">
					<div class="flex items-center h-9 px-4 border-b border-line text-[0.8125rem] font-semibold text-ink-muted">Code</div>
					<div ref="editorRef" class="relative flex-1 min-h-0">
						<div v-if="isLoading" class="absolute inset-0 grid place-items-center text-[0.875rem] text-ink-muted">Loading the editor…</div>
					</div>
				</SplitterPanel>

				<SplitterResizeHandle
					class="group relative flex items-center justify-center data-[orientation=horizontal]:w-2 data-[orientation=vertical]:h-2 bg-surface-sunken transition-colors hover:bg-fill-strong"
				>
					<div class="rounded-full bg-line-strong group-data-[orientation=horizontal]:h-8 group-data-[orientation=horizontal]:w-1 group-data-[orientation=vertical]:w-8 group-data-[orientation=vertical]:h-1" />
				</SplitterResizeHandle>

				<SplitterPanel :default-size="42" :min-size="15" class="flex flex-col min-h-0 min-w-0">
					<div class="flex items-center justify-between h-9 px-4 border-b border-line">
						<span class="text-[0.8125rem] font-semibold text-ink-muted">
							Result
							<span v-if="executionTime !== null" class="ml-2 font-medium tabular-nums text-ink-tertiary">{{ executionTime }} ms</span>
						</span>
						<button
							type="button"
							class="h-7 px-2.5 rounded-[var(--ct-radius-sm)] text-[0.8125rem] font-semibold transition-colors"
							:class="copied ? 'bg-positive-soft text-positive-ink' : 'text-ink-muted hover:text-ink hover:bg-fill'"
							@click="copyOutput"
						>{{ copied ? 'Copied' : 'Copy' }}</button>
					</div>

					<div class="flex-1 p-4 overflow-auto" aria-live="polite">
						<div v-if="typeErrors.length > 0" class="mb-4 p-3 rounded-[var(--ct-radius-md)] bg-caution-soft">
							<p class="m-0 mb-1.5 text-[0.8125rem] font-semibold text-caution-ink">Type errors</p>
							<p v-for="(err, i) in typeErrors" :key="i" class="m-0 font-mono text-[0.8125rem] text-caution-ink">
								Line {{ err.line }}: {{ err.message }}
							</p>
						</div>

						<p v-if="error" class="m-0 mb-4 p-3 rounded-[var(--ct-radius-md)] bg-negative-soft font-mono text-[0.8125rem] text-negative-ink">{{ error }}</p>

						<pre
							v-if="output && outputEntries.length > 0"
							class="m-0 mb-4 pb-4 font-mono text-[0.8125rem] leading-relaxed text-ink-muted whitespace-pre-wrap break-words border-b border-line"
						>{{ output }}</pre>

						<div v-if="outputEntries.length > 0" class="flex flex-col">
							<div v-for="entry in outputEntries" :key="entry.name" class="py-3 border-b border-line first:pt-0 last:border-b-0">
								<div class="flex flex-wrap items-center gap-2 mb-1.5">
									<span class="font-mono text-[0.875rem] font-semibold text-ink">{{ entry.name }}</span>
									<span v-if="entry.type" class="px-2 py-0.5 rounded-[var(--ct-radius-sm)] bg-accent-soft font-mono text-[0.75rem] text-accent-ink">{{ entry.type }}</span>
								</div>
								<pre class="ct-json m-0 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap break-words" v-html="highlightJson(entry.value)" />
							</div>
						</div>

						<pre
							v-else-if="output && !error"
							class="m-0 font-mono text-[0.8125rem] leading-relaxed text-ink whitespace-pre-wrap break-words"
						>{{ output }}</pre>

						<p v-else-if="!error" class="m-0 text-[0.875rem] text-ink-muted">The result of the last line shows here.</p>
					</div>
				</SplitterPanel>
			</SplitterGroup>
		</div>

		<template #fallback>
			<div class="h-[32rem] ct-panel" />
		</template>
	</ClientOnly>
</template>

<style scoped>
.ct-select {
	appearance: none;
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23808898' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3E%3C/svg%3E");
	background-size: 1.25rem;
	background-position: right 0.375rem center;
	background-repeat: no-repeat;
}
</style>
