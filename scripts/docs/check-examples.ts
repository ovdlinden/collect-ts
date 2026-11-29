/**
 * Runs every example in the generated method guides (docs/reference/*.md) and
 * compares its result with the `// →` output written under it. Then runs every
 * live code block on the site through the browser's runner, which must not throw.
 *
 * Run: bun run docs:examples   (after bun run docs:generate)
 * Exits non-zero when an example's output does not match or a live block throws.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import { parseLiveExample } from '../../docs/.vitepress/plugins/markdown-playground.ts';
import { formatResult } from '../../docs/.vitepress/theme/components/Playground/format.ts';
import { runSnippet } from '../../docs/.vitepress/theme/components/Playground/run.ts';
import * as lib from '../../src/index.ts';

const GUIDES = 'docs/reference';
const transpiler = new Bun.Transpiler({ loader: 'ts' });

Object.assign(globalThis, lib);

interface Example {
	file: string;
	line: number;
	code: string;
	expected: string;
}

/** Split each ```typescript fence into code/expected-output pairs at its `// →` markers. */
export function extractExamples(file: string, markdown: string): Example[] {
	const examples: Example[] = [];
	const lines = markdown.split('\n');
	for (let i = 0; i < lines.length; i++) {
		if (!/^```(typescript|ts)\b/.test(lines[i])) continue;
		let code: string[] = [];
		let start = i + 1;
		for (i++; i < lines.length && !lines[i].startsWith('```'); i++) {
			const arrow = lines[i].match(/^\s*\/\/ → ?(.*)$/);
			if (!arrow) {
				code.push(lines[i]);
				continue;
			}
			const expected = [arrow[1]];
			while (i + 1 < lines.length && /^\s*\/\/(?! →)/.test(lines[i + 1]) && !lines[i + 1].startsWith('```')) {
				expected.push(lines[++i].replace(/^\s*\/\/ ?/, ''));
			}
			if (code.join('').trim())
				examples.push({ file, line: start, code: code.join('\n'), expected: expected.join('\n') });
			code = [];
			start = i + 2;
		}
	}
	return examples;
}

/** Render a value the way the docs write results. */
export function render(value: unknown): string {
	return formatResult(value, lib.isCollection);
}

/** Compare loosely: whitespace, quotes, trailing commas, `Collection` labels and notes in parentheses do not matter. */
export function normalize(text: string): string {
	return text
		.replace(/\\n/g, '\n')
		.replace(/\s+\([^()]*(\([^()]*\)[^()]*)*\)\s*$/, '')
		.replace(/\bCollection(<[^>]*>)?\s*/g, '')
		.replace(/"/g, "'")
		.replace(/'(\d+)':/g, '$1:')
		.replace(/\s+/g, '')
		.replace(/,([\]}])/g, '$1');
}

/** Docs often show a keyed result by its values: `[2, 3]` for `{ 2: 2, 5: 3 }`, at any depth. */
function valuesOf(value: unknown): unknown {
	if (lib.isCollection(value)) return valuesOf((value as unknown as { all(): unknown }).all());
	if (Array.isArray(value)) return value.map(valuesOf);
	if (value && typeof value === 'object' && Object.keys(value).every((k) => /^\d+$/.test(k))) {
		return Object.values(value).map(valuesOf);
	}
	return value;
}

function evaluate(code: string): unknown {
	// Indirect eval returns the value of the last expression statement. Top-level
	// const/let become var so later examples in the same block share the state.
	// biome-ignore lint/complexity/noCommaOperator: indirect eval runs in global scope
	// biome-ignore lint/security/noGlobalEval: running documented examples is the point of this script
	return (0, eval)(transpiler.transformSync(code).replace(/^(const|let) /gm, 'var '));
}

if (import.meta.main) {
	const results = { passed: 0, failed: [] as string[], skipped: 0 };
	for (const name of readdirSync(GUIDES).sort()) {
		// index.md and extending.md are hand-written walkthroughs whose examples build on each other
		if (!name.endsWith('.md') || name === 'index.md' || name === 'extending.md') continue;
		const file = join(GUIDES, name);
		for (const example of extractExamples(file, readFileSync(file, 'utf-8'))) {
			if (/…|\.\.\.|random|shuffle|Date|dump|dd\(/i.test(example.code + example.expected)) {
				results.skipped++;
				continue;
			}
			let actual: string;
			let values = '';
			try {
				const result = evaluate(example.code);
				actual = render(result);
				values = render(valuesOf(result));
			} catch (error) {
				actual = `throws ${(error as Error).name}: ${(error as Error).message}`;
			}
			const exp = normalize(example.expected);
			if (exp === normalize(actual) || exp === normalize(values)) results.passed++;
			else
				results.failed.push(
					`${example.file}:${example.line}\n    expected: ${example.expected.replace(/\n/g, ' ')}\n    actual:   ${actual}`,
				);
		}
	}
	for (const failure of results.failed) console.log(failure);
	console.log(`\n${results.passed} passed, ${results.failed.length} failed, ${results.skipped} skipped`);

	// Every editable block must run as written; mark the ones that cannot as ```ts static
	const live = { count: 0, failed: [] as string[] };
	const md = new MarkdownIt();
	const pages = readdirSync('docs', { recursive: true, encoding: 'utf-8' }).filter(
		(path) => path.endsWith('.md') && !path.split('/').some((part) => part.startsWith('.') || part === 'node_modules'),
	);
	for (const page of pages.sort()) {
		const file = join('docs', page);
		for (const token of md.parse(readFileSync(file, 'utf-8'), {})) {
			const example = token.type === 'fence' && parseLiveExample(token.info, token.content);
			if (!example) continue;
			live.count++;
			const log = console.log;
			console.log = () => {};
			try {
				runSnippet(example.code);
			} catch (error) {
				live.failed.push(`${file}:${(token.map?.[0] ?? 0) + 1}\n    throws: ${(error as Error).message}`);
			} finally {
				console.log = log;
			}
		}
	}
	for (const failure of live.failed) console.log(failure);
	console.log(`${live.count - live.failed.length} live blocks run, ${live.failed.length} throw`);

	process.exit(results.failed.length || live.failed.length ? 1 : 0);
}
