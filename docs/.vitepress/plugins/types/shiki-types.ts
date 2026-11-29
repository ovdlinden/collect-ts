import typescript from '@shikijs/langs/typescript';
import type { Element, ElementContent } from 'hast';
import type { HighlighterCore, ShikiTransformer, ThemedToken } from 'shiki';
import { createHighlighterCoreSync, splitTokens } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { relayDark, relayLight } from '../../theme/shiki.ts';
import { type Analysis, analyze } from './sample.ts';

/**
 * Types from the compiler, in the code. Every TypeScript block is compiled with
 * TypeScript 7 when the site builds, and every name in it carries the type the
 * compiler gives it, shown on hover (components/TypeTip.vue).
 *
 * Every block must compile, or the build fails, so no example can drift from
 * the library's types. A block marked ` ```ts types ` also prints `// ^?`
 * queries inline and the compiler's error under a line marked
 * `// [!code error]`, which must fail to compile. Names samples may use
 * without declaring them are in fixtures.d.ts.
 */

/** Errors fail `vitepress build`; in dev they show on the page and in the terminal. */
const strict = process.argv.includes('build');

let highlighter: HighlighterCore | undefined;
const typeHighlighter = () =>
	(highlighter ??= createHighlighterCoreSync({
		themes: [relayLight, relayDark],
		langs: [typescript],
		engine: createJavaScriptRegexEngine(),
	}));

const el = (
	tagName: string,
	className: string,
	children: ElementContent[],
	extra: Record<string, string> = {},
): Element => ({
	type: 'element',
	tagName,
	properties: className ? { class: className, ...extra } : extra,
	children,
});
const text = (value: string): ElementContent => ({ type: 'text', value });

/** A type, highlighted with the same themes as the code around it. */
function typeHast(type: string): ElementContent[] {
	const { tokens } = typeHighlighter().codeToTokens(type, {
		lang: 'typescript',
		themes: { light: 'relay-light', dark: 'relay-dark' },
		defaultColor: false,
	});
	return tokens.flatMap((line, i) => [
		...(i ? [text('\n')] : []),
		...line.map((t) => {
			const style = Object.entries(t.htmlStyle ?? {})
				.map(([k, v]) => `${k}:${v}`)
				.join(';');
			return el('span', '', [text(t.content)], style ? { style } : {});
		}),
	]);
}

const classes = (node: Element): string[] => {
	const value = node.properties?.class;
	return Array.isArray(value) ? value.map(String) : String(value ?? '').split(/\s+/);
};
const isLine = (node: ElementContent): node is Element => node.type === 'element' && classes(node).includes('line');

export function transformerTypes(): ShikiTransformer {
	const analyses = new WeakMap<object, Analysis>();

	return {
		name: 'ct-types',
		preprocess(code, options) {
			if (!/^(ts|typescript)$/.test(options.lang ?? '')) return;
			const meta = (options.meta as { __raw?: string } | undefined)?.__raw ?? '';
			const strictBlock = /(^|\s)types(\s|$)/.test(meta);

			const analysis = analyze(code);
			const unexpected = analysis.problems.filter((p) => !p.expected);
			if (!strictBlock) {
				if (unexpected.length) {
					const message = `[docs] a code sample does not compile:\n  ${unexpected.map((p) => `TS${p.code} on line ${p.line + 1}: ${p.message}`).join('\n  ')}\n\n${code}`;
					if (strict) throw new Error(message);
					console.warn(message);
					return;
				}
				analyses.set(this.meta, { ...analysis, queries: [], problems: [] });
				return analysis.code;
			}

			const marked = analysis.code
				.split('\n')
				.map((line, i) => ({ line, i }))
				.filter(({ line, i }) => /\[!code error\]/.test(line) && !analysis.problems.some((p) => p.line === i));

			const complaints = [
				...unexpected.map((p) => `TS${p.code} on line ${p.line + 1}: ${p.message}`),
				...marked.map(({ i }) => `line ${i + 1} is marked as an error, but it compiles`),
				...analysis.queries
					.filter((q) => q.text === 'no type here')
					.map((q) => `the ^? under line ${q.line + 1} points at nothing the compiler can name`),
			];
			if (complaints.length) {
				const message = `[docs] a \`types\` code sample does not compile as written:\n  ${complaints.join('\n  ')}\n\n${code}`;
				if (strict) throw new Error(message);
				console.warn(message);
			}

			analyses.set(this.meta, analysis);
			return analysis.code;
		},

		pre(pre) {
			if (analyses.has(this.meta)) this.addClassToHast(pre, 'has-types');
		},

		tokens(lines) {
			const analysis = analyses.get(this.meta);
			if (!analysis) return;
			const points = new Set<number>();
			for (const h of analysis.hovers) points.add(h.start).add(h.end);
			for (const p of analysis.problems) if (p.line >= 0) points.add(p.start).add(p.end);
			return splitTokens(lines, points);
		},

		span(hast, _line, _col, _lineEl, token: ThemedToken) {
			const analysis = analyses.get(this.meta);
			if (!analysis) return;
			const end = token.offset + token.content.length;

			const wrong = analysis.problems.some((p) => p.line >= 0 && p.start < end && token.offset < p.end);
			if (wrong) this.addClassToHast(hast, 'ct-wrong');

			const hover = analysis.hovers.find((h) => h.start === token.offset && h.end === end);
			if (!hover) return;
			this.addClassToHast(hast, 'ct-ref');
			hast.properties['data-type'] = hover.text;
			hast.properties.tabindex = '-1';
		},

		code(code) {
			const analysis = analyses.get(this.meta);
			if (!analysis) return;

			// What goes under each line: the query's type, or the compiler's error
			const under = new Map<number, Element[]>();
			const add = (line: number, node: Element) => under.set(line, [...(under.get(line) ?? []), node]);
			for (const q of analysis.queries) {
				add(
					q.line,
					el('span', 'line ct-query vp-copy-ignore', [
						text(' '.repeat(q.column)),
						el('span', 'ct-query-caret', [text('^')]),
						text(' '),
						...typeHast(q.text),
					]),
				);
			}
			for (const p of analysis.problems) {
				if (p.line < 0) continue;
				add(
					p.line,
					el('span', 'line ct-problem vp-copy-ignore', [
						el('span', 'ct-problem-code', [text(`TS${p.code}`)]),
						text(` ${p.message}`),
					]),
				);
			}

			const children: ElementContent[] = [];
			let index = -1;
			for (const child of code.children) {
				children.push(child);
				if (!isLine(child)) continue;
				index++;
				for (const node of under.get(index) ?? []) children.push(text('\n'), node);
			}
			code.children = children;
		},
	};
}
