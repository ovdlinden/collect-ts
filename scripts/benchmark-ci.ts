#!/usr/bin/env tsx
/**
 * CI Benchmark Runner
 *
 * Runs vitest benchmarks and outputs JSON in github-action-benchmark format.
 * Usage: bun run bench:ci
 *
 * Results come from Vitest 5's JSON reporter, which carries each test's
 * benchmark results. Every test runs one `bench.compare()` and is named like
 * the describe block it replaced, so entries keep their old names:
 * "<group> | <benchmark>".
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

interface BenchmarkResult {
	name: string;
	unit: string;
	value: number;
	range?: string;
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

const files = ['benchmarks/collect-vs-native.bench.ts', 'benchmarks/lazy.bench.ts'];

/** Benchmarks tracked over time: the collect-ts side of each comparison. */
const tracked = [/^collect-ts:\s*collect\(/, /^(LazyCollection|Collection \(eager\)|LazyCollection\.range)$/];

async function runBenchmarks(): Promise<VitestJsonReport> {
	const reportDir = mkdtempSync(join(tmpdir(), 'collect-ts-bench-'));
	const reportPath = join(reportDir, 'report.json');

	try {
		const code = await new Promise<number | null>((resolve, reject) => {
			const proc = spawn(
				'bun',
				['run', 'bench', '--run', '--reporter=default', '--reporter=json', `--outputFile.json=${reportPath}`, ...files],
				{ stdio: 'inherit' },
			);
			proc.on('close', resolve);
			proc.on('error', reject);
		});

		if (code !== 0) {
			throw new Error(`Benchmarks failed with code ${code}`);
		}
		if (!existsSync(reportPath)) {
			throw new Error('Vitest wrote no JSON report');
		}

		return JSON.parse(readFileSync(reportPath, 'utf-8')) as VitestJsonReport;
	} finally {
		rmSync(reportDir, { recursive: true, force: true });
	}
}

/**
 * Operations per second, computed the way Vitest 4 computed `hz`: 1000 divided
 * by the mean latency in milliseconds.
 */
function opsPerSecond(meanLatencyMs: number): number {
	return meanLatencyMs > 0 ? 1000 / meanLatencyMs : 0;
}

function parseBenchmarkReport(report: VitestJsonReport): BenchmarkResult[] {
	const results: BenchmarkResult[] = [];

	for (const file of report.testResults) {
		for (const test of file.assertionResults) {
			for (const benchmark of test.benchmarks ?? []) {
				for (const task of benchmark.tasks) {
					if (!tracked.some((pattern) => pattern.test(task.name))) continue;

					results.push({
						name: `${test.title} | ${task.name}`,
						unit: 'ops/sec',
						value: opsPerSecond(task.latency.mean),
					});
				}
			}
		}
	}

	return results;
}

async function main() {
	console.log('Running benchmarks...\n');

	try {
		const report = await runBenchmarks();
		const results = parseBenchmarkReport(report);

		if (results.length === 0) {
			console.error('No benchmark results found!');
			process.exit(1);
		}

		console.log('\n--- Parsed Results ---');
		for (const r of results) {
			console.log(`${r.name}: ${r.value.toLocaleString()} ${r.unit}`);
		}

		// Write JSON for github-action-benchmark
		const outputPath = process.env.BENCHMARK_OUTPUT || 'benchmark-results.json';
		writeFileSync(outputPath, JSON.stringify(results, null, 2));
		console.log(`\nResults written to ${outputPath}`);
	} catch (error) {
		console.error('Benchmark failed:', error);
		process.exit(1);
	}
}

main();
