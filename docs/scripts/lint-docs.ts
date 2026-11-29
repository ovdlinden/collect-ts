#!/usr/bin/env bun
/**
 * House-style linter for the docs. Enforces the checkable rules in
 * docs/.ai/writing.md, so a violation fails the build instead of drifting back in.
 *
 *   bun run docs:lint
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIRECTIVES } from '../.vitepress/plugins/markdown-directives.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Directories that hold no site pages. `.ai` holds the house style and is linted with it. */
const IGNORE_DIRS = new Set(['node_modules', '.vitepress', '.git', 'public', 'scripts']);

/** Fence languages whose bodies have no `//` comment syntax to check. */
const PASSTHROUGH_LANGS = new Set(['text', 'md', 'markdown', 'console', 'bash', 'sh', 'json', 'php', '']);

/** Words the writing guide bans in prose: they sell instead of showing. */
const MARKETING =
	/\b(blazing(ly)?|powerful|seamless(ly)?|effortless(ly)?|elegant(ly)?|simply|super[- ]?fast|it'?s worth noting|in order to)\b/i;

/** Addresses from before 1.0. The site forwards them, but pages link the new ones. */
const OLD_LINK = /\]\((\/0\d-[\w-]+|\/for\/[\w-]+|\/collections\/[\w#-]*)\)/;

const EMOJI = /[\u{2460}-\u{24FF}\u{2600}-\u{27BF}\u{1F000}-\u{1FAFF}]/u;
const EMDASH = /—/;
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const DIRECTIVE = /<!--\s*ct:([\w-]+)/;
const KNOWN = new Set<string>(DIRECTIVES);

interface Violation {
	file: string;
	line: number;
	msg: string;
}
const errors: Violation[] = [];
const add = (file: string, line: number, msg: string) => errors.push({ file, line, msg });

function lintMarkdown(file: string, text: string): void {
	const lines = text.split('\n');
	const generated = text.includes('Generated from the JSDoc');
	const page = !file.startsWith('.ai/');
	let fence: { marker: string; len: number; lang: string; start: number } | null = null;
	let h1 = 0;

	// Frontmatter: every hand-written page says what it is, for search and link previews.
	const front = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
	if (page && !generated && file !== 'index.md') {
		if (!/^title:/m.test(front)) add(file, 1, 'frontmatter without a title');
		if (!/^description:/m.test(front)) add(file, 1, 'frontmatter without a description');
	}

	lines.forEach((line, i) => {
		const n = i + 1;
		const m = FENCE.exec(line);
		if (m) {
			const marker = m[1][0];
			const len = m[1].length;
			const rest = m[2].trim();
			if (!fence) {
				const lang = rest.split(/\s+/)[0] ?? '';
				if (!lang) add(file, n, 'code fence without a language tag');
				fence = { marker, len, lang, start: n };
				return;
			}
			if (marker === fence.marker && len >= fence.len && rest === '') {
				fence = null;
				return;
			}
		}

		if (EMDASH.test(line)) add(file, n, 'em-dash (U+2014)');
		if (EMOJI.test(line)) add(file, n, 'emoji or enclosed glyph');

		if (fence) {
			if (PASSTHROUGH_LANGS.has(fence.lang)) return;
			// Only `// →` results and their continuation lines, and `// ^?` type queries, may be comments.
			const code = line.replace(/\b[a-z][\w+.-]*:\/\/\S+/gi, '');
			if (/\/\/(?!\s*(\[!code|→|\.{3}|…|\^\?)|\s+[\w[\]{}'"(-])/.test(code) && !/→/.test(code))
				add(file, n, 'comment inside a code fence (explain it in the prose)');
			return;
		}

		// Prose
		if (/^# /.test(line)) h1++;
		const directive = DIRECTIVE.exec(line);
		if (directive && !KNOWN.has(directive[1])) add(file, n, `unknown directive ct:${directive[1]}`);
		if (page && !generated) {
			const word = MARKETING.exec(line.replace(/`[^`]*`/g, ''));
			if (word) add(file, n, `"${word[0]}" (show it instead, see .ai/writing.md)`);
			const old = OLD_LINK.exec(line);
			if (old) add(file, n, `link to an old address ${old[1]}`);
		}
	});

	if (fence) add(file, (fence as { start: number }).start, 'unterminated code fence');
	if (page && h1 > 1) add(file, 1, `${h1} h1 headings (a page has one)`);
}

function* markdownFiles(dir: string): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			if (!IGNORE_DIRS.has(entry.name)) yield* markdownFiles(join(dir, entry.name));
		} else if (entry.name.endsWith('.md') && entry.name !== 'README.md') {
			yield join(dir, entry.name);
		}
	}
}

let count = 0;
for (const path of markdownFiles(root)) {
	count++;
	lintMarkdown(relative(root, path), readFileSync(path, 'utf8'));
}

if (errors.length) {
	console.error(`FAIL docs lint: ${errors.length} violation(s)\n`);
	for (const e of errors) console.error(`  ${e.file}:${e.line}  ${e.msg}`);
	process.exit(1);
}
console.log(`OK docs lint: clean (${count} files)`);
