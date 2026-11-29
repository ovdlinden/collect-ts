/**
 * Measures real consumer bundle sizes by bundling small entry files against dist/
 * with Bun's bundler (minified, tree-shaken), then gzipping the output.
 *
 * Writes docs/.vitepress/theme/data/bundle-sizes.json for the docs site.
 * Run after `tsdown` (bun run build does both).
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = resolve('dist');
const OUTPUT_FILE = 'docs/.vitepress/theme/data/bundle-sizes.json';

interface Size {
	raw: number;
	gzip: number;
}

const workDir = mkdtempSync(join(tmpdir(), 'collect-ts-size-'));

async function bundleSize(name: string, source: string): Promise<Size> {
	const entry = join(workDir, `${name}.js`);
	writeFileSync(entry, source);
	const result = await Bun.build({ entrypoints: [entry], minify: true, target: 'browser', format: 'esm' });
	if (!result.success) {
		throw new AggregateError(result.logs, `Bundling "${name}" failed`);
	}
	const code = new Uint8Array(await result.outputs[0].arrayBuffer());
	return { raw: code.byteLength, gzip: gzipSync(code).byteLength };
}

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	const kb = bytes / 1024;
	return kb < 10 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`;
}

async function countMethods(): Promise<number> {
	const methods = await Bun.file('docs/.vitepress/theme/data/methods.json').json();
	return Array.isArray(methods) ? methods.length : Object.keys(methods).length;
}

try {
	// Everything reachable from the main entry, nothing shaken away.
	const full = await bundleSize('full', `import * as lib from '${DIST}/index.js';\nconsole.log(lib);\n`);

	// A typical chain built with createCollection() and only the methods it uses.
	const TREESHAKEN_METHODS = ['filter', 'map', 'sortBy', 'first'];
	const treeshaken = await bundleSize(
		'treeshaken',
		`import { createCollection } from '${DIST}/core/index.js';\n` +
			TREESHAKEN_METHODS.map((m) => `import { ${m}Method as ${m} } from '${DIST}/methods/${m}.js';\n`).join('') +
			`const collect = createCollection([filter, map, sortBy, first]);\n` +
			`console.log(collect([1, 2, 3]).filter((x) => x > 1).map((x) => x * 2).sortBy((x) => x).first());\n`,
	);

	// A single standalone function from collect-ts/fn.
	const standalone = await bundleSize(
		'standalone',
		`import { filter } from '${DIST}/fn/index.js';\nconsole.log(filter([1, 2, 3], (x) => x > 1));\n`,
	);

	const methodCount = await countMethods();
	const sizes = {
		generatedAt: new Date().toISOString(),
		methodCount,
		full: { ...full, formatted: formatBytes(full.gzip) },
		treeshaken: { ...treeshaken, formatted: formatBytes(treeshaken.gzip), methods: TREESHAKEN_METHODS },
		standalone: { ...standalone, formatted: `~${formatBytes(standalone.gzip)}` },
	};

	writeFileSync(OUTPUT_FILE, `${JSON.stringify(sizes, null, '\t')}\n`);

	console.log('Bundle sizes (minified + gzip):');
	console.log(`  Full library: ${sizes.full.formatted}`);
	console.log(`  Tree-shaken:  ${sizes.treeshaken.formatted}`);
	console.log(`  Standalone:   ${sizes.standalone.formatted}`);
	console.log(`  Methods:      ${methodCount}`);
	console.log(`Written to ${OUTPUT_FILE}`);
} finally {
	rmSync(workDir, { recursive: true, force: true });
}
