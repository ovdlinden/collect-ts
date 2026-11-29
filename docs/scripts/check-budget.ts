/**
 * Checks the built site against its size budget, so pages stay quick to open
 * and to move between. Run after `vitepress build`:
 *
 *   bun docs/scripts/check-budget.ts
 *
 * - A page's lean chunk, the script a first visit hydrates, stays under 64 KB.
 *   Page content is static HTML, so this is only the page's own components.
 * - A page's full chunk, which an in-site page change loads, stays under 48 KB
 *   gzipped.
 * - The theme chunk, which every page loads, stays under 90 KB.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1024;
const budget = { lean: 64 * KB, fullGzip: 48 * KB, theme: 90 * KB };

if (import.meta.main) {
	const assets = join(import.meta.dirname, '../.vitepress/dist/assets');
	const files = readdirSync(assets, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.js'));
	const failures: string[] = [];
	const kb = (n: number) => `${(n / KB).toFixed(1)} KB`;

	for (const file of files) {
		const bytes = readFileSync(join(assets, file));
		if (/\.md\.[\w-]+\.lean\.js$/.test(file)) {
			if (bytes.length > budget.lean) failures.push(`${file} is ${kb(bytes.length)}, over ${kb(budget.lean)}`);
		} else if (/\.md\.[\w-]+\.js$/.test(file)) {
			const gzip = gzipSync(bytes).length;
			if (gzip > budget.fullGzip) failures.push(`${file} is ${kb(gzip)} gzipped, over ${kb(budget.fullGzip)}`);
		} else if (/^chunks\/theme\.[\w-]+\.js$/.test(file)) {
			if (bytes.length > budget.theme) failures.push(`${file} is ${kb(bytes.length)}, over ${kb(budget.theme)}`);
		}
	}

	if (!files.length) {
		console.error('✗ No built site: run `vitepress build` first');
		process.exit(1);
	}
	for (const failure of failures) console.error(`✗ ${failure}`);
	if (failures.length) process.exit(1);
	console.log(`✓ ${files.length} scripts within the size budget`);
}
