/**
 * Compiles every TypeScript block in the docs with TypeScript 7, the way the
 * site does when it builds (.vitepress/plugins/types), and lists the ones that
 * don't compile.
 *
 * A block marked ` ```ts types ` that doesn't compile as written fails. Any
 * other block that doesn't compile only shows plain on the site, without types
 * on hover; it is listed so the gap can be closed, in the example or in the
 * library's types. Pass `--strict` to fail on those too.
 *
 *   bun run docs:types [--strict]
 *
 * Runs on Node: the compiler's API talks to tsgo over a pipe Bun can't open yet.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLiveExample } from '../.vitepress/plugins/markdown-playground.ts';
import { COMPILER_VERSION, close } from '../.vitepress/plugins/types/probe.ts';
import { analyze } from '../.vitepress/plugins/types/sample.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', '.vitepress', 'scripts', '.ai', 'public']);
const strictAll = process.argv.includes('--strict');

function* pages(dir: string): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			if (!SKIP.has(entry.name)) yield* pages(join(dir, entry.name));
		} else if (entry.name.endsWith('.md') && entry.name !== 'README.md') yield join(dir, entry.name);
	}
}

interface Gap {
	where: string;
	strict: boolean;
	message: string;
}

const gaps: Gap[] = [];
let blocks = 0;
const started = performance.now();

for (const file of pages(root)) {
	const lines = readFileSync(file, 'utf8').split('\n');
	for (let i = 0; i < lines.length; i++) {
		const open = /^(`{3,})(ts|typescript)\b(.*)$/.exec(lines[i]);
		if (!open) continue;
		const start = i;
		const body: string[] = [];
		for (i++; i < lines.length && !lines[i].startsWith(open[1]); i++) body.push(lines[i]);

		const info = `${open[2]}${open[3]}`;
		const live = parseLiveExample(info, body.join('\n'));
		const code = live ? live.shown : body.join('\n');
		const strict = /(^|\s)types(\s|$)/.test(open[3]);
		blocks++;

		const problems = analyze(code).problems.filter((p) => !p.expected);
		if (!problems.length) continue;
		const first = problems[0];
		gaps.push({
			where: `${relative(root, file)}:${start + 1}`,
			strict,
			message: `TS${first.code} ${first.message}${problems.length > 1 ? ` (+${problems.length - 1} more)` : ''}`,
		});
	}
}
close();

const failing = gaps.filter((g) => g.strict || strictAll);
const seconds = ((performance.now() - started) / 1000).toFixed(1);
console.log(`TypeScript ${COMPILER_VERSION}: ${blocks - gaps.length} of ${blocks} code blocks compile (${seconds}s)\n`);
for (const g of gaps) console.log(`  ${g.strict ? 'FAIL' : 'plain'}  ${g.where}\n         ${g.message.slice(0, 200)}`);
if (failing.length) {
	console.error(`\n${failing.length} block(s) must compile.`);
	process.exit(1);
}
