import type MarkdownIt from 'markdown-it';
import { highlightOutput } from '../theme/components/Playground/format.ts';

const OUTPUT_START = /^\s*\/\/\s*→\s?(.*)$/;
const OUTPUT_CONTINUATION = /^\s*\/\/ ?(.*)$/;

export interface LiveExample {
	lang: string;
	/** The code without its `// →` output lines, as the editor runs it */
	code: string;
	/** The code as the page shows it, with any `// ^?` type queries */
	shown: string;
	/** The output written under the code, one entry per line */
	expected: string[];
}

/**
 * A TypeScript block is live when it ends in exactly one `// →` output and is
 * not marked `static` or titled (titled blocks belong to code groups).
 */
export function parseLiveExample(info: string, content: string): LiveExample | null {
	const [lang, ...modifiers] = info.trim().split(/\s+/);
	if (lang !== 'ts' && lang !== 'typescript') return null;
	if (modifiers.includes('static') || info.includes('[')) return null;

	const lines = content.replace(/\s+$/, '').split('\n');
	const start = lines.findIndex((line) => OUTPUT_START.test(line));
	if (start <= 0) return null;

	const expected = [OUTPUT_START.exec(lines[start])?.[1] ?? ''];
	for (const line of lines.slice(start + 1)) {
		if (OUTPUT_START.test(line)) return null;
		const continuation = OUTPUT_CONTINUATION.exec(line);
		if (!continuation) return null;
		expected.push(continuation[1]);
	}

	const shown = lines.slice(0, start).join('\n').replace(/\s+$/, '');
	// `// ^?` lines ask the compiler for a type (plugins/types); the editor gets the program without them
	const code = shown
		.split('\n')
		.filter((line) => !/^\s*\/\/\s*\^\?\s*$/.test(line))
		.join('\n');
	return code.trim() ? { lang, code, shown, expected } : null;
}

function escapeAttribute(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/\n/g, '&#10;');
}

const EDIT_ICON =
	'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>';

/**
 * Turns every live TypeScript block into a playground block: the highlighted
 * code, then its written output underneath. It is plain HTML with no component,
 * so pages with dozens of examples stay static markup. Clicking a block, or its
 * Edit button, upgrades just that block into an editor (theme/components/PlaygroundHost.vue).
 * Use ```ts static to keep a block read-only.
 */
export function playgroundPlugin(md: MarkdownIt): void {
	const fence = md.renderer.rules.fence!;

	md.renderer.rules.fence = (tokens, idx, options, env, self) => {
		const token = tokens[idx];
		const example = parseLiveExample(token.info, token.content);
		if (!example) return fence(tokens, idx, options, env, self);

		// The block shows its output itself, below the code
		token.content = `${example.shown}\n`;
		const html = fence(tokens, idx, options, env, self);

		const expected = example.expected.join('\n');
		return [
			`<div class="playground-block" data-playground data-code="${escapeAttribute(example.code)}" data-expected="${escapeAttribute(expected)}">`,
			`<div class="playground-code">${html}</div>`,
			'<div class="playground-output">',
			'<span class="playground-arrow" aria-hidden="true">→</span>',
			`<pre class="playground-value" v-pre>${highlightOutput(expected)}</pre>`,
			`<button type="button" class="playground-hint ct-hit" aria-label="Edit and run this example" aria-pressed="false">${EDIT_ICON}<span aria-hidden="true">Edit</span></button>`,
			'</div>',
			'</div>\n',
		].join('');
	};
}
