/**
 * Generate benchmark data for the docs.
 *
 * Run: bun run bench:docs
 *
 * Runs the benchmarks with Vitest's JSON reporter, which in Vitest 5 carries
 * each test's benchmark results, and generates the JSON that Benchmarks.vue,
 * BenchmarkSpeedup.vue and HomepageLazyDemo.vue import.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface BenchmarkOps {
	name: string;
	native: { ops: string };
	collectTs: { ops: string };
	speedup: string;
}

function formatOps(hz: number): string {
	if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(1)}M`;
	if (hz >= 1_000) return `${(hz / 1_000).toFixed(1)}K`;
	return hz.toFixed(0);
}

function calculateSpeedup(collectOps: number, nativeOps: number): string {
	if (nativeOps === 0) return 'N/A';
	const ratio = collectOps / nativeOps;
	return `${ratio.toFixed(1)}x`;
}

interface ParsedBench {
	name: string;
	hz: number;
}

interface ParsedGroup {
	operation: string;
	size: string;
	benches: ParsedBench[];
}

/** The parts of Vitest 5's JSON report (`--reporter=json`) this script reads. */
interface VitestJsonReport {
	testResults: {
		name: string;
		assertionResults: {
			title: string;
			status: string;
			benchmarks?: { name: string; tasks: { name: string; latency: { mean: number } }[] }[];
		}[];
	}[];
}

/**
 * Operations per second, computed the way Vitest 4 computed `hz`: 1000 divided
 * by the mean latency in milliseconds. Vitest 5 prints `throughput.mean` (the
 * mean of per-sample ops/s) in its table instead, which runs a little lower.
 */
function opsPerSecond(meanLatencyMs: number): number {
	return meanLatencyMs > 0 ? 1000 / meanLatencyMs : 0;
}

/**
 * Turn the JSON report into one group per benchmark test. Each test in
 * benchmarks/*.bench.ts runs one `bench.compare()`, named like the describe
 * block it replaced: "sum @ 10K", "Early termination: ...".
 */
function parseVitestReport(report: VitestJsonReport): ParsedGroup[] {
	const groups: ParsedGroup[] = [];

	for (const file of report.testResults) {
		for (const test of file.assertionResults) {
			const benches = (test.benchmarks ?? []).flatMap((benchmark) =>
				benchmark.tasks.map((task) => ({ name: task.name, hz: opsPerSecond(task.latency.mean) })),
			);
			if (benches.length === 0) continue;

			const sized = test.title.match(/^(.+?)\s+@\s+(\d+K?M?)$/i);
			groups.push({
				operation: (sized ? sized[1] : test.title).trim(),
				size: sized ? sized[2].toUpperCase() : 'N/A',
				benches,
			});
		}
	}

	return groups;
}

const operationMappings = [
	{ key: 'sum', displayName: 'sum', nativePattern: /native.*reduce/i, collectPattern: /collect.*sum/i },
	{
		key: 'avg',
		displayName: 'avg',
		nativePattern: /native.*items\.length|reduce.*length/i,
		collectPattern: /collect.*avg/i,
	},
	{ key: 'filter', displayName: 'filter', nativePattern: /native.*filter/i, collectPattern: /collect.*where/i },
	{ key: 'pluck', displayName: 'pluck', nativePattern: /native.*map/i, collectPattern: /collect.*pluck/i },
	{ key: 'unique', displayName: 'unique', nativePattern: /native.*Set/i, collectPattern: /collect.*unique/i },
	{
		key: 'groupBy',
		displayName: 'groupBy',
		nativePattern: /native.*reduce.*acc/i,
		collectPattern: /collect.*groupBy|ArrayCollection.*groupBy/i,
	},
	{
		key: 'find',
		displayName: 'find',
		nativePattern: /native.*find/i,
		collectPattern: /collect.*firstWhere|ArrayCollection.*firstWhere/i,
	},
	{
		key: 'chained',
		displayName: 'filter → map → reduce',
		nativePattern: /native.*filter.*map.*reduce|filter\(\)\.map\(\)\.reduce/i,
		collectPattern: /collect.*where.*pluck.*sum|Collection.*where.*pluck.*sum/i,
	},
];

// Lazy benchmark scenarios
const lazyScenarios = [
	{
		key: 'early-termination',
		displayName: 'Early exit (take 10 from 1M)',
		groupPattern: /early termination/i,
	},
	{
		key: 'first-match',
		displayName: 'First match',
		groupPattern: /first match/i,
	},
	{
		key: 'chained-transforms',
		displayName: 'Chained (filter→map→filter→map)',
		groupPattern: /chained.*filter/i,
	},
	{
		key: 'full-processing',
		displayName: 'Full processing (no early exit)',
		groupPattern: /full processing/i,
	},
	{
		key: 'range',
		displayName: 'Range generation',
		groupPattern: /range.*sum/i,
	},
];

interface LazyBenchmarkResult {
	name: string;
	rawLoop: { ops: string; hz: number };
	nativeArray: { ops: string; hz: number };
	nativeGenerator: { ops: string; hz: number };
	collectionEager: { ops: string; hz: number };
	lazyCollection: { ops: string; hz: number };
}

function extractLazyBenchmarkData(groups: ParsedGroup[]): LazyBenchmarkResult[] {
	const results: LazyBenchmarkResult[] = [];

	for (const scenario of lazyScenarios) {
		const group = groups.find((g) => scenario.groupPattern.test(g.operation));
		if (!group) continue;

		const rawLoop = group.benches.find((b) => /raw for loop/i.test(b.name));
		const nativeArray = group.benches.find((b) => /native array/i.test(b.name));
		const nativeGenerator = group.benches.find((b) => /native generator/i.test(b.name));
		const collectionEager = group.benches.find((b) => /collection \(eager\)/i.test(b.name));
		const lazyCollection = group.benches.find((b) => /lazycollection/i.test(b.name));

		if (rawLoop && nativeGenerator && lazyCollection) {
			results.push({
				name: scenario.displayName,
				rawLoop: { ops: formatOps(rawLoop.hz), hz: rawLoop.hz },
				nativeArray: nativeArray ? { ops: formatOps(nativeArray.hz), hz: nativeArray.hz } : { ops: 'N/A', hz: 0 },
				nativeGenerator: { ops: formatOps(nativeGenerator.hz), hz: nativeGenerator.hz },
				collectionEager: collectionEager
					? { ops: formatOps(collectionEager.hz), hz: collectionEager.hz }
					: { ops: 'N/A', hz: 0 },
				lazyCollection: { ops: formatOps(lazyCollection.hz), hz: lazyCollection.hz },
			});
		}
	}

	return results;
}

function extractBenchmarkData(groups: ParsedGroup[]): Record<string, BenchmarkOps[]> {
	const sizes = ['10K', '100K', '1M'] as const;
	const result: Record<string, BenchmarkOps[]> = {};

	for (const size of sizes) {
		result[size] = [];

		for (const mapping of operationMappings) {
			// Find group matching this operation and size
			const group = groups.find((g) => {
				const normalizedOp = g.operation.toLowerCase();
				return normalizedOp.includes(mapping.key.toLowerCase()) && g.size === size;
			});

			if (!group) continue;

			// Find native and collect-ts benches within the group
			const nativeBench = group.benches.find((b) => mapping.nativePattern.test(b.name));
			const collectBench = group.benches.find((b) => mapping.collectPattern.test(b.name));

			if (nativeBench && collectBench) {
				result[size].push({
					name: mapping.displayName,
					native: { ops: formatOps(nativeBench.hz) },
					collectTs: { ops: formatOps(collectBench.hz) },
					speedup: calculateSpeedup(collectBench.hz, nativeBench.hz),
				});
			}
		}
	}

	return result;
}

/**
 * Run the given bench files through `bun run bench` (node with --expose-gc)
 * and return Vitest's JSON report. The default reporter streams progress.
 */
function runBenchmark(...benchFiles: string[]): Promise<VitestJsonReport> {
	const reportDir = mkdtempSync(join(tmpdir(), 'collect-ts-bench-'));
	const reportPath = join(reportDir, 'report.json');

	return new Promise<VitestJsonReport>((resolve, reject) => {
		const child = spawn(
			'bun',
			[
				'run',
				'bench',
				'--run',
				'--reporter=default',
				'--reporter=json',
				`--outputFile.json=${reportPath}`,
				...benchFiles,
			],
			{ cwd: join(__dirname, '../..'), stdio: 'inherit' },
		);

		child.on('close', (code) => {
			if (!existsSync(reportPath)) {
				reject(new Error(`Benchmark failed with code ${code} and wrote no report`));
				return;
			}
			const report = JSON.parse(readFileSync(reportPath, 'utf-8')) as VitestJsonReport;
			const failed = report.testResults.flatMap((file) =>
				file.assertionResults.filter((test) => test.status === 'failed').map((test) => test.title),
			);
			if (failed.length > 0) {
				// Keep partial results, as before: the extractors skip missing groups.
				console.warn(`\nBenchmarks failed: ${failed.join(', ')}`);
			}
			resolve(report);
		});

		child.on('error', reject);
	}).finally(() => rmSync(reportDir, { recursive: true, force: true }));
}

async function main() {
	console.log('Running benchmarks... (this may take a few minutes)\n');

	try {
		const report = await runBenchmark('benchmarks/collect-vs-native.bench.ts', 'benchmarks/lazy.bench.ts');
		const groups = parseVitestReport(report);

		const eagerGroups = groups.filter((g) => g.size !== 'N/A');
		console.log(`\nParsed ${eagerGroups.length} eager benchmark groups`);
		const eagerData = extractBenchmarkData(eagerGroups);

		const lazyGroups = groups.filter((g) => g.size === 'N/A');
		console.log(`Parsed ${lazyGroups.length} lazy benchmark groups`);
		const lazyData = extractLazyBenchmarkData(lazyGroups);

		// Combine results
		const data = {
			...eagerData,
			lazy: lazyData,
		};

		// Ensure data directory exists
		const dataDir = join(__dirname, '../.vitepress/theme/data');
		mkdirSync(dataDir, { recursive: true });

		const outputPath = join(dataDir, 'benchmark-results.json');
		writeFileSync(outputPath, JSON.stringify(data, null, 2));

		console.log(`\nBenchmark data written to: ${outputPath}`);
		console.log('\nEager results:', Object.keys(eagerData).length, 'sizes');
		console.log('Lazy results:', lazyData.length, 'scenarios');
	} catch (error) {
		console.error('Error running benchmarks:', error);
		process.exit(1);
	}
}

main();
