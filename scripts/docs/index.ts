#!/usr/bin/env tsx
/**
 * Documentation Scripts Entry Point
 *
 * CLI for checking Laravel collection documentation sync.
 *
 * Usage:
 *   bun run docs:check    - Check method coverage and baseline freshness
 *   bun run docs:sync     - Fetch Laravel docs and update baseline
 */

import { parseArgs } from 'node:util';
import { runCheck } from './check.ts';
import { runSync } from './sync.ts';

export type { CheckDeps, CheckError, CheckResult, MethodSyncStatus } from './check.ts';
// Re-export commands
export { runCheck } from './check.ts';
export { compareBaseline } from './core/comparator.ts';
export { extractPublicMethods, extractPublicMethodsFromSource } from './core/extractor.ts';
// Re-export core functions
export { parseCollectionsDocs } from './core/parser.ts';
export type {
	BaselineStatus,
	CodeExample,
	FetchError,
	FileError,
	MethodDoc,
	ParsedDocs,
	Result,
} from './core/types.ts';
// Re-export core types for programmatic use
export { BASELINE_PATH, err, LARAVEL_VERSION, ok } from './core/types.ts';
export type { SyncDeps, SyncError, SyncResult } from './sync.ts';
export { runSync } from './sync.ts';

/**
 * CLI entry point
 */
async function main(): Promise<void> {
	const { values, positionals } = parseArgs({
		options: {
			help: { type: 'boolean', short: 'h' },
		},
		allowPositionals: true,
	});

	const [command = 'check'] = positionals;

	if (values.help) {
		console.log(`
Documentation Sync CLI

Usage:
  docs [command] [options]

Commands:
  check     Check method coverage and baseline freshness (default)
  sync      Fetch Laravel docs and update baseline

Options:
  -h, --help     Show this help message

Examples:
  docs                    # Run check
  docs check              # Check method coverage
  docs sync               # Update baseline from Laravel
`);
		return;
	}

	switch (command) {
		case 'check': {
			const result = await runCheck();
			if (!result.ok) {
				process.exit(1);
			}
			const { baselineStatus, syncStatus } = result.value;
			if (syncStatus.missingFromTs.length > 0 || !baselineStatus.exists || !baselineStatus.upToDate) {
				process.exit(1);
			}
			break;
		}

		case 'sync': {
			const result = await runSync();
			if (!result.ok) {
				process.exit(1);
			}
			break;
		}

		default:
			console.error(`Unknown command: ${command}`);
			console.error('Run with --help for usage information');
			process.exit(1);
	}
}

// Run if executed directly
const isMain =
	typeof import.meta.url === 'string' &&
	typeof process.argv[1] === 'string' &&
	import.meta.url === `file://${process.argv[1]}`;

if (isMain) {
	main().catch((error) => {
		console.error(`\n${error instanceof Error ? error.message : String(error)}\n`);
		process.exit(1);
	});
}
