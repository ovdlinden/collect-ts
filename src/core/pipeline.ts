/**
 * Pipeline execution system for deferred operations.
 * Enables lazy evaluation and optimized execution paths.
 */

import { arrayFilterByKey, arrayFilterBySetKey, arrayMapByKey, sortItemsBy } from './arrayUtils.ts';
import type { WhereOperator } from './types.ts';

/** @internal Execution mode for deferred pipeline */
export type ExecutionMode = 'compiled' | 'iterator' | 'eager';

/** @internal Deferred operation descriptor with compilability flag */
export type Operation =
	// Key-based filter (compilable to for-loop condition)
	| { type: 'filter'; key: string; value: unknown; operator: string; compilable: true }
	// Callback-based filter (requires iterator)
	| { type: 'filterCallback'; callback: (item: unknown, index: number) => boolean; compilable: false }
	// Set-based filter (compilable with Set.has)
	| { type: 'filterSet'; key: string; values: Set<unknown>; include: boolean; compilable: true }
	// Key-based map/pluck (compilable)
	| { type: 'map'; key: string; compilable: true }
	// Callback-based map (requires iterator)
	| { type: 'mapCallback'; callback: (item: unknown, index: number) => unknown; compilable: false }
	// Take first n items (compilable with early break)
	| { type: 'take'; n: number; compilable: true }
	// Skip first n items (compilable with counter)
	| { type: 'skip'; n: number; compilable: true }
	// Key-based sort (materializing - flushes pipeline)
	| { type: 'sort'; key: string; descending: boolean; compilable: true }
	// Complex operations (always iterator)
	| { type: 'complex'; name: string; args: unknown[]; compilable: false };

/**
 * Run pipeline operations in order on a source array.
 *
 * A run of filter/map/skip/take operations is fused into one loop over the source, which
 * stops as soon as a `take` is satisfied or `limit` results exist. A `sort` needs every
 * item, so it ends the run before it and the operations after it start a new one.
 *
 * @param ops - Array of operations to apply
 * @param source - Source array to process
 * @param limit - Optional limit on result count
 * @returns Processed array (the source itself when nothing changes it)
 */
export function runPipeline<T>(ops: Operation[], source: T[], limit?: number): T[] {
	let result: unknown[] = source;
	let start = 0;
	for (let i = 0; i < ops.length; i++) {
		const op = ops[i];
		if (op.type === 'sort') {
			result = runSegment(ops, start, i, result);
			result = sortItemsBy(result, (item) => (item as Record<string, unknown>)[op.key], op.descending);
			start = i + 1;
		}
	}
	return runSegment(ops, start, ops.length, result, limit) as T[];
}

/** Operator codes for key-based filters, resolved once per run instead of once per item. */
const LOOSE_EQ = 0;
const STRICT_EQ = 1;
const LOOSE_NE = 2;
const GT = 3;
const LT = 4;
const GTE = 5;
const LTE = 6;

/** Same operator table as arrayFilterByKey: an unknown operator compares loosely. */
function operatorCode(operator: string): number {
	switch (operator) {
		case '===':
			return STRICT_EQ;
		case '!=':
		case '<>':
			return LOOSE_NE;
		case '>':
			return GT;
		case '<':
			return LT;
		case '>=':
			return GTE;
		case '<=':
			return LTE;
		default:
			return LOOSE_EQ;
	}
}

function compare(itemValue: unknown, code: number, value: unknown): boolean {
	switch (code) {
		case STRICT_EQ:
			return itemValue === value;
		case LOOSE_NE:
			// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
			return itemValue != value;
		case GT:
			return (itemValue as number) > (value as number);
		case LT:
			return (itemValue as number) < (value as number);
		case GTE:
			return (itemValue as number) >= (value as number);
		case LTE:
			return (itemValue as number) <= (value as number);
		default:
			// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
			return itemValue == value;
	}
}

/** Apply `ops[from..to)` (none of them a sort) to `source`, keeping at most `limit` results. */
function runSegment(ops: Operation[], from: number, to: number, source: unknown[], limit?: number): unknown[] {
	const count = to - from;
	if (count === 0) {
		return limit !== undefined && source.length > limit ? source.slice(0, limit) : source;
	}
	const stages = ops.slice(from, to);

	// Without an early stop, one tight loop per operation beats a shared loop that
	// dispatches on the operation (and reads a different key) for every item
	if (limit === undefined && !stages.some((op) => op.type === 'take')) {
		let result = source;
		for (const op of stages) result = runSingle(op, result);
		return result;
	}

	// One loop for the whole run, so it can stop as soon as the take or limit is met.
	// Each item walks the operations until one drops it; per-stage counters track
	// skip/take progress and the index a callback sees.
	const codes = stages.map((op) => (op.type === 'filter' ? operatorCode(op.operator) : 0));
	const counters = new Array<number>(count).fill(0);
	const max = limit ?? Number.POSITIVE_INFINITY;
	const result: unknown[] = [];
	if (max <= 0) return result;

	outer: for (let i = 0; i < source.length; i++) {
		let item = source[i];
		for (let j = 0; j < count; j++) {
			const op = stages[j];
			switch (op.type) {
				case 'filter':
					if (!compare((item as Record<string, unknown>)[op.key], codes[j], op.value)) continue outer;
					break;
				case 'filterSet':
					if (op.values.has((item as Record<string, unknown>)[op.key]) !== op.include) continue outer;
					break;
				case 'filterCallback':
					if (!op.callback(item, counters[j]++)) continue outer;
					break;
				case 'map':
					item = (item as Record<string, unknown>)[op.key];
					break;
				case 'mapCallback':
					item = op.callback(item, counters[j]++);
					break;
				case 'skip':
					// slice() semantics: a fractional count is truncated
					if (counters[j] < Math.trunc(op.n)) {
						counters[j]++;
						continue outer;
					}
					break;
				case 'take':
					// Nothing after this item can get past a full take
					if (counters[j] >= Math.trunc(op.n)) break outer;
					counters[j]++;
					break;
			}
		}
		result.push(item);
		if (result.length >= max) break;
	}
	return result;
}

/** A run of one operation: the tight single-purpose loops. */
function runSingle(op: Operation, source: unknown[]): unknown[] {
	switch (op.type) {
		case 'filter':
			return arrayFilterByKey(
				source as Record<string, unknown>[],
				op.key,
				op.value,
				op.operator as WhereOperator | '===',
			);
		case 'filterCallback':
			return source.filter((item, i) => op.callback(item, i));
		case 'map':
			return arrayMapByKey(source as Record<string, unknown>[], op.key);
		case 'mapCallback':
			return source.map((item, i) => op.callback(item, i));
		case 'filterSet':
			return arrayFilterBySetKey(source as Record<string, unknown>[], op.key, op.values, op.include);
		case 'take':
			return source.length > op.n ? source.slice(0, op.n) : source;
		case 'skip':
			return op.n > 0 ? source.slice(op.n) : source;
		default:
			return source;
	}
}

/**
 * Check if all operations are compilable (key-based).
 */
export function allOpsCompilable(ops: Operation[]): boolean {
	return ops.every((op) => op.compilable);
}

/**
 * Choose optimal execution mode based on source and operations.
 *
 * @param hasArraySource - Whether source is an array (not iterator)
 * @param ops - Pending operations
 * @param terminal - Terminal operation name
 * @param sourceLength - Length of source array (if known)
 * @returns Optimal execution mode
 */
export function chooseExecutionMode(
	hasArraySource: boolean,
	ops: Operation[],
	terminal: string,
	sourceLength?: number,
): ExecutionMode {
	// Must use iterator for non-array sources
	if (!hasArraySource) return 'iterator';

	// No ops? Direct access (eager)
	if (ops.length === 0) return 'eager';

	// Any non-compilable op? Use iterator
	if (!allOpsCompilable(ops)) return 'iterator';

	// All ops are compilable (key-based)
	// Small source + full terminal? Eager is acceptable
	if (sourceLength !== undefined && sourceLength < 1000 && terminal === 'all') return 'eager';

	// Compiled loop for key-based ops (fastest path)
	return 'compiled';
}
