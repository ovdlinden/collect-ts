/**
 * unique method - Category A (standalone + method)
 * Returns unique items, optionally by key.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { valueRetriever } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

/**
 * A set that answers "has a loosely equal (`==`) value been added?". Primitives
 * follow JavaScript's `==`: `1`, `'1'` and `true` match, `null` matches
 * `undefined`, `NaN` matches nothing. Objects match by reference only.
 * Lookups take constant time, except that BigInts are compared by a scan.
 */
export function looseSet(): { has(value: unknown): boolean; add(value: unknown): void } {
	const exact = new Set<unknown>();
	const numbers = new Set<number>();
	const numericStrings = new Set<number>();
	// BigInt == string parses the string as a BigInt, so those pairs are scanned
	const primitives: unknown[] = [];
	const bigints: bigint[] = [];
	let nullish = false;

	return {
		has(value) {
			if (value === null || value === undefined) return nullish;
			const type = typeof value;
			if (type === 'bigint') {
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				return primitives.some((p) => p == value);
			}
			// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
			if (bigints.length > 0 && type !== 'object' && bigints.some((b) => b == value)) return true;
			if (type === 'number' || type === 'boolean') {
				const n = Number(value);
				return numbers.has(n) || numericStrings.has(n);
			}
			if (type === 'string') return exact.has(value) || numbers.has(Number(value));
			return exact.has(value);
		},
		add(value) {
			if (value === null || value === undefined) {
				nullish = true;
				return;
			}
			const type = typeof value;
			if (type !== 'object' && type !== 'function') primitives.push(value);
			if (type === 'bigint') {
				bigints.push(value as bigint);
			} else if (type === 'number' || type === 'boolean') {
				const n = Number(value);
				if (!Number.isNaN(n)) numbers.add(n);
			} else if (type === 'string') {
				exact.add(value);
				const n = Number(value);
				if (!Number.isNaN(n)) numericStrings.add(n);
			} else {
				exact.add(value);
			}
		},
	};
}

/**
 * Standalone unique function. Compares loosely (`==`), like Laravel.
 */
export function unique<T>(items: readonly T[], key?: keyof T | ((item: T) => unknown)): T[] {
	const getValue = !key
		? (item: T) => item
		: typeof key === 'function'
			? key
			: (item: T) => (item as Record<string, unknown>)[key as string];
	const seen = looseSet();
	const result: T[] = [];
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		const id = getValue(item);
		if (!seen.has(id)) {
			seen.add(id);
			result.push(item);
		}
	}
	return result;
}

export const uniqueMethod: MethodDefinition<'unique'> = {
	name: 'unique',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key?: ValueRetriever<T, unknown>,
	): CoreCollection<T, CK> {
		const getValue = valueRetriever<T, unknown>(key || undefined);
		const seen = looseSet();
		return filterKeepingKeys(this, (item, k) => {
			const id = getValue(item, k);
			if (seen.has(id)) return false;
			seen.add(id);
			return true;
		});
	},
};
