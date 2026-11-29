import type { MarkdownRenderer } from 'vitepress';
import { COMPILER_VERSION } from './types/probe.ts';
import { chainTypes, splitSample } from './types/sample.ts';

/**
 * collect-ts directives: one markdown file, two readings.
 *
 * Every page is plain markdown that reads well on GitHub. On the site, HTML
 * comments of the form `<!-- ct:name args -->` upgrade the block right after
 * them into a design system component. On GitHub the plain block shows instead.
 *
 *   ct:hero                  the next h1, its paragraphs, the ordered list after them and an
 *                            optional ```ts chain, one call per line, with its setup above
 *                            `// ---cut---` → Hero; the compiler supplies the chain's types
 *   ct:label Text            the next h2 gets a section label (home page)
 *   ct:cards                 the next two-column table → CardGrid; a link in the first cell links the card
 *   ct:stats                 the next two-column table (value, what it measures) → StatRow
 *   ct:rail [lazy] title="…" note="…"
 *                            the next ordered list of `code` count → Rail
 *   ct:compare               the next two fences, titled `ts [Native]` and `ts [collect-ts]` → Compare
 *   ct:summary               the next table → a compact method summary (generated reference pages)
 *   ct:method signature="…"  the next h3 and everything up to the next method → a method entry,
 *                            plain HTML built here (`methodEntry`), so the page renders it as static markup
 *   ct:bench size=1M         the next table (a snapshot) → BenchTable, drawn from the benchmark data
 *   ct:sizes                 the next table (a snapshot) → BundleSizeTable, from the build's sizes
 *   ct:cta                   the next paragraph's single link → CtaLink
 *   ct:replace <markup>      the next block → this markup
 *   ct:hide                  drop the next block: plain-markdown readers need it, the site shows it elsewhere
 *
 * An unknown directive, or one not followed by what it needs, fails the build.
 */

// biome-ignore lint/suspicious/noExplicitAny: markdown-it's Token is not exported by vitepress
type Token = any;

const DIRECTIVE = /^<!--\s*ct:([\w-]+)([\s\S]*?)-->\s*$/;

/** A value as a Vue prop binding. JSON is a valid JS expression. */
const bind = (value: unknown) => `"${JSON.stringify(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`;

const PLAY_ICON =
	'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 5l11 7-11 7z" /></svg>';

/**
 * One method in the reference: its heading (the markdown h3, so the page's
 * contents and permalinks still find it), its signature, a link to try it,
 * then the description and examples. It is plain HTML with no component, so
 * Vue keeps it as a static string: a reference page with a hundred methods
 * costs no more to show than the HTML itself.
 */
export function methodEntry(
	name: string,
	signature: string | undefined,
	code: string,
	heading: string,
	body: string,
	esc: (s: string) => string,
): string {
	// The playground reads code from the hash, without the `// →` result lines.
	const tryCode = code
		.split('\n')
		.filter((line) => !/^\s*\/\/\s?→/.test(line))
		.join('\n')
		.trim();
	const tryLink = tryCode
		? `<a href="/playground#${btoa(encodeURIComponent(tryCode))}" class="ct-method-try ct-hit" aria-label="Try it: ${esc(name)} in the playground">${PLAY_ICON}Try it</a>`
		: '';

	// `pluck(path, key?): Collection` → the parameters and what it returns, set apart.
	let sig = '';
	if (signature) {
		const open = signature.indexOf('(');
		const at = signature.lastIndexOf('): ');
		const params = open < 0 ? '' : signature.slice(open, at < 0 ? undefined : at + 1);
		const returns = at < 0 ? '' : signature.slice(at + 3);
		const ret = returns
			? `<span class="ct-method-arrow"> → </span><span class="ct-method-returns">${esc(returns)}</span>`
			: '';
		sig = `<p class="ct-method-sig" v-pre><code><span class="ct-method-name">${esc(name)}</span>${esc(params)}${ret}</code></p>`;
	}

	return `<section class="ct-method" data-method="${esc(name)}">\n<div class="ct-method-head">\n${heading}\n${tryLink}</div>\n${sig}\n<div class="ct-method-body">\n${body}\n</div>\n</section>`;
}

export function parseArgs(raw: string): { words: string[]; named: Record<string, string> } {
	const named: Record<string, string> = {};
	const words: string[] = [];
	for (const m of raw.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
		if (m[2] !== undefined) named[m[1]] = m[2];
		else words.push(m[1]);
	}
	return { words, named };
}

export const DIRECTIVES = [
	'hero',
	'label',
	'cards',
	'stats',
	'rail',
	'compare',
	'method',
	'summary',
	'bench',
	'sizes',
	'cta',
	'replace',
	'hide',
] as const;

export function directivesPlugin(md: MarkdownRenderer): void {
	const esc = md.utils.escapeHtml;

	md.core.ruler.push('ct-directives', (state) => {
		const tokens: Token[] = state.tokens;
		const env = state.env;
		const where = env.relativePath ?? 'a page';
		const fail = (message: string): never => {
			throw new Error(`[docs] ${where}: ${message}`);
		};

		const htmlBlock = (content: string): Token => {
			const t = new state.Token('html_block', '', 0);
			t.content = `${content}\n`;
			t.block = true;
			return t;
		};
		const render = (slice: Token[]) => md.renderer.render(slice, md.options, env).trim();
		const inlineHtml = (t: Token): string => md.renderer.renderInline(t.children ?? [], md.options, env).trim();
		const textOf = (t: Token): string =>
			(t.children ?? [])
				.filter((c: Token) => c.type === 'text' || c.type === 'code_inline')
				.map((c: Token) => c.content)
				.join('')
				.trim();
		const blockEnd = (i: number): number => {
			if (tokens[i]?.nesting !== 1) return i;
			let depth = 0;
			for (let j = i; j < tokens.length; j++) {
				depth += tokens[j].nesting;
				if (depth === 0) return j;
			}
			return tokens.length - 1;
		};
		const tableRows = (i: number): Token[][] => {
			if (tokens[i]?.type !== 'table_open') fail('expected a table after the directive');
			const rows: Token[][] = [];
			let row: Token[] | null = null;
			let inBody = false;
			for (let j = i; j <= blockEnd(i); j++) {
				const t = tokens[j];
				if (t.type === 'tbody_open') inBody = true;
				if (!inBody) continue;
				if (t.type === 'tr_open') row = [];
				else if (t.type === 'tr_close' && row) rows.push(row);
				else if (t.type === 'inline' && row) row.push(t);
			}
			return rows;
		};

		// A paragraph that ends in a colon right before a code block is that block's caption.
		for (let i = 0; i + 3 < tokens.length; i++) {
			if (tokens[i].type !== 'paragraph_open' || tokens[i].level !== 0) continue;
			if (!/:\s*$/.test(tokens[i + 1].content) || tokens[i + 3]?.type !== 'fence') continue;
			tokens[i].attrJoin('class', 'ct-caption');
		}

		// A bullet list of nothing but code names (functions, methods, options) is set in columns.
		for (let i = 0; i < tokens.length; i++) {
			if (tokens[i].type !== 'bullet_list_open') continue;
			const end = blockEnd(i);
			const items = tokens.slice(i, end + 1).filter((t: Token) => t.type === 'inline');
			const onlyCode = items.every((t: Token) => t.children?.length === 1 && t.children[0].type === 'code_inline');
			if (items.length >= 6 && onlyCode) tokens[i].attrJoin('class', 'ct-code-list');
		}

		let spanEnd = -1;

		const handlers: Record<(typeof DIRECTIVES)[number], (args: string, at: number) => Token[] | null> = {
			hero(_args, at) {
				if (tokens[at]?.tag !== 'h1') fail('ct:hero needs the page title (an h1) right after it');
				const title = textOf(tokens[at + 1]);
				let k = blockEnd(at) + 1;
				const lead: string[] = [];
				while (tokens[k]?.type === 'paragraph_open') {
					lead.push(`<p>${inlineHtml(tokens[k + 1])}</p>`);
					k = blockEnd(k) + 1;
				}
				const ideas: string[] = [];
				if (tokens[k]?.type === 'ordered_list_open') {
					const end = blockEnd(k);
					for (let j = k; j <= end; j++) if (tokens[j].type === 'inline') ideas.push(inlineHtml(tokens[j]));
					k = end + 1;
				}
				let chainAttr = '';
				if (tokens[k]?.type === 'fence') {
					const { prelude, code } = splitSample(tokens[k].content);
					const lines = code
						.split('\n')
						.map((l: string) => l.trim())
						.filter(Boolean);
					if (!lines[0]?.startsWith('collect(') || lines.slice(1).some((l: string) => !l.startsWith('.')))
						fail('the ct:hero chain is collect(…) and then one .call() per line');
					chainAttr = ` :chain=${bind(chainTypes(prelude.replace(/^.*---cut---.*$/m, ''), lines))} compiler="${COMPILER_VERSION}"`;
					k++;
				}
				spanEnd = k - 1;
				const ideaAttr = ideas.length ? ` :ideas=${bind(ideas)}` : '';
				return [htmlBlock(`<Hero title="${esc(title)}"${ideaAttr}${chainAttr}>\n${lead.join('\n')}\n</Hero>`)];
			},
			label(args, at) {
				if (tokens[at]?.tag !== 'h2') fail('ct:label goes right before an h2');
				tokens[at].attrSet('data-label', args.trim());
				return null;
			},
			cards(_args, at) {
				const cards = tableRows(at).map(([title, body]) => {
					const link = (title.children ?? []).find((c: Token) => c.type === 'link_open')?.attrGet('href');
					const href = link ? ` href="${esc(link)}"` : '';
					return `<Card${href}><template #title>${esc(textOf(title))}</template>${inlineHtml(body)}</Card>`;
				});
				return [htmlBlock(`<CardGrid>\n${cards.join('\n')}\n</CardGrid>`)];
			},
			stats(_args, at) {
				const stats = tableRows(at).map(
					([value, label]) => `<Stat value="${esc(textOf(value))}" label="${esc(textOf(label))}" />`,
				);
				return [htmlBlock(`<StatRow>\n${stats.join('\n')}\n</StatRow>`)];
			},
			rail(args, at) {
				const { words, named } = parseArgs(args);
				if (tokens[at]?.type !== 'ordered_list_open') fail('ct:rail needs an ordered list of `code` count');
				const steps: { code: string; count?: string }[] = [];
				for (let j = at; j <= blockEnd(at); j++) {
					if (tokens[j].type !== 'inline') continue;
					const kids: Token[] = tokens[j].children ?? [];
					const code = kids.find((c) => c.type === 'code_inline')?.content;
					if (!code) fail('every ct:rail step starts with inline code');
					const count = kids
						.filter((c) => c.type === 'text')
						.map((c) => c.content)
						.join('')
						.replace(/^[\s:—–-]+/, '')
						.trim();
					steps.push(count ? { code, count } : { code });
				}
				const mode = words.includes('lazy') ? 'lazy' : 'eager';
				const title = named.title ? ` title="${esc(named.title)}"` : '';
				const note = named.note ? ` note="${esc(named.note)}"` : '';
				return [
					htmlBlock(
						`<div class="ct-wide ct-panel p-6"><Rail mode="${mode}"${title}${note} :steps=${bind(steps)} /></div>`,
					),
				];
			},
			compare(_args, at) {
				const fences: Token[] = [];
				let k = at;
				while (fences.length < 2 && tokens[k]?.type === 'fence') {
					fences.push(tokens[k]);
					k++;
				}
				if (fences.length !== 2) fail('ct:compare needs two code fences right after it');
				spanEnd = k - 1;
				const sides = fences.map((fence) => {
					const title = /\[([^\]]+)\]/.exec(fence.info)?.[1] ?? '';
					fence.info = `${fence.info.replace(/\s*\[[^\]]*\]/, '').trim()} static`;
					return { title, html: render([fence]) };
				});
				return [
					htmlBlock(
						`<Compare before="${esc(sides[0].title)}" after="${esc(sides[1].title)}">\n<template #before>\n${sides[0].html}\n</template>\n<template #after>\n${sides[1].html}\n</template>\n</Compare>`,
					),
				];
			},
			method(args, at) {
				const { named } = parseArgs(args);
				if (tokens[at]?.tag !== 'h3') fail('ct:method goes right before a method’s h3');
				// The method runs to the next method, the next h2, or the end of the page.
				let k = blockEnd(at) + 1;
				while (k < tokens.length) {
					const t = tokens[k];
					if (t.type === 'heading_open' && (t.tag === 'h2' || t.tag === 'h3')) break;
					if (t.type === 'html_block' && DIRECTIVE.test(t.content.trim())) break;
					k = blockEnd(k) + 1;
				}
				spanEnd = k - 1;
				const name = textOf(tokens[at + 1]).replace(/\(\)$/, '');
				const firstCode = tokens.slice(at, k).find((t) => t.type === 'fence')?.content ?? '';
				const heading = render(tokens.slice(at, blockEnd(at) + 1));
				const body = render(tokens.slice(blockEnd(at) + 1, k));
				return [htmlBlock(methodEntry(name, named.signature, firstCode.trim(), heading, body, esc))];
			},
			summary(_args, at) {
				tableRows(at);
				tokens[at].attrJoin('class', 'ct-summary');
				// The topic is the first header; the empty second one gets a name screen readers announce.
				for (let j = at; j <= blockEnd(at); j++) {
					if (tokens[j].type !== 'th_open' || tokens[j + 1]?.type !== 'inline' || tokens[j + 1].content.trim())
						continue;
					const text = new state.Token('text', '', 0);
					text.content = 'What it does';
					tokens[j + 1].content = text.content;
					tokens[j + 1].children = [text];
					tokens[j].attrJoin('class', 'sr-only');
				}
				return null;
			},
			bench(args, at) {
				const { named } = parseArgs(args);
				tableRows(at);
				return [htmlBlock(`<BenchTable${named.size ? ` size="${esc(named.size)}"` : ''} />`)];
			},
			sizes(_args, at) {
				tableRows(at);
				return [htmlBlock('<BundleSizeTable />')];
			},
			cta(_args, at) {
				const kids: Token[] = tokens[at + 1]?.children ?? [];
				const href = kids.find((c) => c.type === 'link_open')?.attrGet('href');
				if (tokens[at]?.type !== 'paragraph_open' || !href) fail('ct:cta needs a paragraph with one link');
				return [htmlBlock(`<CtaLink href="${esc(href)}">${esc(textOf(tokens[at + 1]))}</CtaLink>`)];
			},
			replace(args) {
				return [htmlBlock(args.trim())];
			},
			hide() {
				return [];
			},
		};

		for (let i = 0; i < tokens.length; i++) {
			const t = tokens[i];
			if (t.type !== 'html_block') continue;
			const m = DIRECTIVE.exec(t.content.trim());
			if (!m) continue;
			const name = m[1] as (typeof DIRECTIVES)[number];
			const handler = handlers[name];
			if (!handler) fail(`unknown directive ct:${m[1]}`);
			t.content = '';
			const at = i + 1;
			if (at >= tokens.length) continue;
			spanEnd = blockEnd(at);
			const replacement = handler(m[2], at);
			if (replacement) tokens.splice(at, spanEnd - at + 1, ...replacement);
		}

		structure(tokens, htmlBlock, textOf);
	});
}

type Kind = 'h2' | 'h3' | 'text' | 'code' | 'wide' | 'none';

function kindOf(block: Token[]): Kind {
	const t = block[0];
	switch (t.type) {
		case 'heading_open':
			return t.tag === 'h2' ? 'h2' : t.tag === 'h3' || t.tag === 'h4' ? 'h3' : 'text';
		case 'fence':
			// Code too wide for the column beside the prose stays full width.
			return Math.max(...t.content.split('\n').map((l: string) => l.length)) > 64 ? 'wide' : 'code';
		case 'paragraph_open':
		case 'bullet_list_open':
		case 'ordered_list_open':
		case 'blockquote_open':
			return 'text';
		case 'html_block':
			return t.content.trim() ? 'wide' : 'none';
		default:
			return 'wide';
	}
}

/**
 * Page structure, for pages that open with a Hero (the home page).
 *
 * Everything after the hero goes into `.ct-main`. Each h2 opens a
 * `.ct-section`, with its `ct:label` above it. Each run of prose with exactly
 * one code sample becomes a `.ct-split`, so wide screens set the code beside
 * the prose that explains it. Source order is kept, so narrow screens read it
 * top to bottom.
 */
function structure(tokens: Token[], htmlBlock: (s: string) => Token, _textOf: (t: Token) => string): void {
	const heroAt = tokens.findIndex((t) => t.type === 'html_block' && t.content.trimStart().startsWith('<Hero'));
	if (heroAt < 0) return;

	const blocks: Token[][] = [];
	for (let j = heroAt + 1; j < tokens.length; ) {
		let end = j;
		if (tokens[j].nesting === 1) {
			let depth = 0;
			for (end = j; end < tokens.length; end++) {
				depth += tokens[end].nesting;
				if (depth === 0) break;
			}
		}
		blocks.push(tokens.slice(j, end + 1));
		j = end + 1;
	}

	const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
	const out: Token[] = [];
	let chunk: Token[][] = [];
	const flush = () => {
		const kinds = chunk.map(kindOf);
		let prefix = kinds.indexOf('wide');
		if (prefix < 0) prefix = chunk.length;
		const head = kinds.slice(0, prefix);
		const prose = head.filter((k) => k === 'text').length;
		if (head.filter((k) => k === 'code').length === 1 && prose > 0) {
			out.push(htmlBlock('<div class="ct-split">'), ...chunk.slice(0, prefix).flat(), htmlBlock('</div>'));
			out.push(...chunk.slice(prefix).flat());
		} else {
			out.push(...chunk.flat());
		}
		chunk = [];
	};

	let open = false;
	const close = () => {
		flush();
		if (open) out.push(htmlBlock('</section>'));
		open = false;
	};
	for (const block of blocks) {
		const kind = kindOf(block);
		if (kind === 'h3') flush();
		if (kind === 'h2') {
			close();
			open = true;
			const label = block[0].attrGet('data-label');
			out.push(htmlBlock('<section class="ct-section">'));
			if (label) out.push(htmlBlock(`<SectionHead label="${esc(label)}" />`));
			out.push(...block);
		} else chunk.push(block);
	}
	close();

	tokens.splice(heroAt + 1, tokens.length, htmlBlock('<div class="ct-main ct-prose">'), ...out, htmlBlock('</div>'));
}
