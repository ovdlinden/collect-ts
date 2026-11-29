/**
 * Fast array utilities for Collection performance optimization.
 *
 * These helpers eliminate V8 callback overhead by using inline for-loops
 * with direct property access instead of native array methods with callbacks.
 *
 * @internal Not exported from index.ts
 */

import type { WhereOperator } from './types.ts';

/**
 * Fast array filter by key with operator comparison.
 */
export function arrayFilterByKey<T, K extends keyof T>(
	items: readonly T[],
	key: K,
	value: unknown,
	operator: WhereOperator | '===' = '==',
): T[] {
	const result: T[] = [];
	const len = items.length;

	// Fast paths for common operators - avoid switch in hot loop
	if (operator === '==' || operator === '=') {
		// The same loop three times on purpose: V8 keeps type feedback per `==` site, so
		// where('active', true) and where('status', 'active') each keep a fast compare
		// instead of sharing one site that has seen every type
		if (typeof value === 'boolean') {
			for (let i = 0; i < len; i++) {
				const item = items[i];
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				if (item[key] == value) result.push(item);
			}
			return result;
		}
		if (typeof value === 'string') {
			for (let i = 0; i < len; i++) {
				const item = items[i];
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				if (item[key] == value) result.push(item);
			}
			return result;
		}
		for (let i = 0; i < len; i++) {
			const item = items[i];
			// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
			if (item[key] == value) result.push(item);
		}
		return result;
	}

	if (operator === '===') {
		for (let i = 0; i < len; i++) {
			const item = items[i];
			if (item[key] === value) result.push(item);
		}
		return result;
	}

	// Slow path for other operators
	for (let i = 0; i < len; i++) {
		const item = items[i];
		const itemValue = item[key];
		let matches = false;

		switch (operator) {
			case '!=':
			case '<>':
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				matches = itemValue != value;
				break;
			case '>':
				matches = (itemValue as number) > (value as number);
				break;
			case '<':
				matches = (itemValue as number) < (value as number);
				break;
			case '>=':
				matches = (itemValue as number) >= (value as number);
				break;
			case '<=':
				matches = (itemValue as number) <= (value as number);
				break;
			default:
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				matches = itemValue == value;
				break;
		}

		if (matches) result.push(item);
	}

	return result;
}

/**
 * Fast array filter by Set membership.
 */
export function arrayFilterBySet<T>(items: readonly T[], set: Set<unknown>, include: boolean): T[] {
	const result: T[] = [];
	const len = items.length;

	for (let i = 0; i < len; i++) {
		const item = items[i];
		if (set.has(item) === include) {
			result.push(item);
		}
	}

	return result;
}

/**
 * Fast array map by key (pluck pattern).
 */
export function arrayMapByKey<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
	const len = items.length;
	const result: T[K][] = new Array(len);

	for (let i = 0; i < len; i++) {
		result[i] = items[i][key];
	}

	return result;
}

/**
 * Fast array find by key with operator comparison.
 */
export function arrayFindByKey<T, K extends keyof T>(
	items: readonly T[],
	key: K,
	value: unknown,
	operator: WhereOperator | '===' = '==',
): T | undefined {
	const len = items.length;

	for (let i = 0; i < len; i++) {
		const item = items[i];
		const itemValue = item[key];
		let matches = false;

		switch (operator) {
			case '===':
				matches = itemValue === value;
				break;
			case '!=':
			case '<>':
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				matches = itemValue != value;
				break;
			case '>':
				matches = (itemValue as number) > (value as number);
				break;
			case '<':
				matches = (itemValue as number) < (value as number);
				break;
			case '>=':
				matches = (itemValue as number) >= (value as number);
				break;
			case '<=':
				matches = (itemValue as number) <= (value as number);
				break;
			default:
				// '=', '==', or unknown operators default to loose equality
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				matches = itemValue == value;
				break;
		}

		if (matches) return item;
	}

	return undefined;
}

/**
 * Fast array filter by Set membership with key access.
 * Used for whereIn/whereNotIn with O(1) lookup per item.
 */
export function arrayFilterBySetKey<T, K extends keyof T>(
	items: readonly T[],
	key: K,
	valueSet: Set<unknown>,
	include: boolean,
): T[] {
	const result: T[] = [];
	const len = items.length;

	for (let i = 0; i < len; i++) {
		const item = items[i];
		const has = valueSet.has(item[key]);
		if (has === include) result.push(item);
	}

	return result;
}

/**
 * Fast array contains check (loose equality).
 */
export function arrayContains<T>(items: readonly T[], value: unknown): boolean {
	const len = items.length;

	for (let i = 0; i < len; i++) {
		// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
		if (items[i] == value) return true;
	}

	return false;
}

/**
 * Fast array groupBy with direct key access.
 * Returns a Map with pre-allocated arrays for each group.
 */
export function arrayGroupByKey<T, K extends keyof T>(items: readonly T[], key: K): Map<string, T[]> {
	const groups = new Map<string, T[]>();
	const len = items.length;

	for (let i = 0; i < len; i++) {
		const item = items[i];
		let groupKey = item[key] as unknown;

		if (typeof groupKey === 'boolean') {
			groupKey = groupKey ? '1' : '0';
		} else if (groupKey === null || groupKey === undefined) {
			groupKey = '';
		} else {
			groupKey = String(groupKey);
		}

		let group = groups.get(groupKey as string);
		if (!group) {
			group = [];
			groups.set(groupKey as string, group);
		}
		group.push(item);
	}

	return groups;
}

/** Below this size a comparator sort beats the radix sort's fixed costs. */
const RADIX_MIN = 200;

/** The radix sort reads float64 words as two uint32 halves, low half first. */
const LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Stable sort of `items` by precomputed sort keys, `keys[i]` belonging to `items[i]`.
 *
 * Keys compare with `<` and `>` and equal keys keep their input order, so the result is
 * the same as `Array.prototype.sort` with that comparator. When every key is a number
 * (and none is NaN) a counting or radix sort gives that same order without calling a
 * comparator n log n times.
 */
export function sortItemsByKeys<T>(items: readonly T[], keys: readonly unknown[], descending: boolean): T[] {
	const n = items.length;
	if (n < 2) return items.slice();

	let numeric = true;
	let int32 = true;
	let min = Number.POSITIVE_INFINITY;
	let max = Number.NEGATIVE_INFINITY;
	for (let i = 0; i < n; i++) {
		const k = keys[i];
		if (typeof k !== 'number' || Number.isNaN(k)) {
			numeric = false;
			break;
		}
		if ((k | 0) !== k) int32 = false;
		if (k < min) min = k;
		if (k > max) max = k;
	}

	if (numeric) {
		if (int32 && max - min < n * 4) return countingSort(items, keys as readonly number[], min, max, descending);
		if (n >= RADIX_MIN && LITTLE_ENDIAN) return radixSort(items, keys as readonly number[], descending);
	}

	const order = descending ? -1 : 1;
	if (keys === items) {
		// Sorting values by themselves needs no key wrappers
		const result = items.slice();
		result.sort((a, b) =>
			(a as unknown as number) < (b as unknown as number)
				? -order
				: (a as unknown as number) > (b as unknown as number)
					? order
					: 0,
		);
		return result;
	}
	const keyed = new Array<{ item: T; key: unknown }>(n);
	for (let i = 0; i < n; i++) keyed[i] = { item: items[i], key: keys[i] };
	keyed.sort((a, b) =>
		(a.key as number) < (b.key as number) ? -order : (a.key as number) > (b.key as number) ? order : 0,
	);
	const result = new Array<T>(n);
	for (let i = 0; i < n; i++) result[i] = keyed[i].item;
	return result;
}

/**
 * Sort items by the key `getKey` reads from each, the way `Array.prototype.sort` with a
 * `<` / `>` comparator on those keys would: stable, and with `undefined` items moved to
 * the end without reading a key from them. `getKey` gets each other item once, with its
 * index in `items`.
 */
export function sortItemsBy<T>(
	items: readonly T[],
	getKey: (item: T, index: number) => unknown,
	descending: boolean,
): T[] {
	if (!items.includes(undefined as T)) {
		const keys = new Array<unknown>(items.length);
		for (let i = 0; i < items.length; i++) keys[i] = getKey(items[i], i);
		return sortItemsByKeys(items, keys, descending);
	}

	const defined: T[] = [];
	const keys: unknown[] = [];
	let undefinedCount = 0;
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		if (item === undefined) {
			undefinedCount++;
			continue;
		}
		defined.push(item);
		keys.push(getKey(item, i));
	}
	const sorted = sortItemsByKeys(defined, keys, descending);
	for (let i = 0; i < undefinedCount; i++) sorted.push(undefined as T);
	return sorted;
}

/** Stable counting sort for int32 keys in a small range. */
function countingSort<T>(items: readonly T[], keys: readonly number[], min: number, max: number, desc: boolean): T[] {
	const n = items.length;
	const counts = new Uint32Array(max - min + 1);
	for (let i = 0; i < n; i++) counts[desc ? max - keys[i] : keys[i] - min]++;
	let sum = 0;
	for (let d = 0; d < counts.length; d++) {
		const c = counts[d];
		counts[d] = sum;
		sum += c;
	}
	const result = new Array<T>(n);
	for (let i = 0; i < n; i++) result[counts[desc ? max - keys[i] : keys[i] - min]++] = items[i];
	return result;
}

/**
 * Stable LSD radix sort on the IEEE-754 bits of non-NaN number keys: six 11-bit digits,
 * skipping digits every key shares. The bits are mapped so unsigned order is numeric order
 * (and inverted for descending), with -0 folded into 0 so the two stay equal.
 */
function radixSort<T>(items: readonly T[], keys: readonly number[], desc: boolean): T[] {
	const n = items.length;
	const words = new Float64Array(n);
	for (let i = 0; i < n; i++) words[i] = keys[i] + 0;
	const halves = new Uint32Array(words.buffer);
	const lo = new Uint32Array(n);
	const hi = new Uint32Array(n);
	const counts = new Uint32Array(6 * 2048);
	const flip = desc ? 0xffffffff : 0;
	for (let i = 0; i < n; i++) {
		let l = halves[2 * i];
		let h = halves[2 * i + 1];
		if (h & 0x80000000) {
			h = ~h;
			l = ~l;
		} else {
			h |= 0x80000000;
		}
		l = (l ^ flip) >>> 0;
		h = (h ^ flip) >>> 0;
		lo[i] = l;
		hi[i] = h;
		counts[l & 0x7ff]++;
		counts[2048 + ((l >>> 11) & 0x7ff)]++;
		counts[4096 + (l >>> 22)]++;
		counts[6144 + (h & 0x7ff)]++;
		counts[8192 + ((h >>> 11) & 0x7ff)]++;
		counts[10240 + (h >>> 22)]++;
	}

	let order = new Uint32Array(n);
	let next = new Uint32Array(n);
	for (let i = 0; i < n; i++) order[i] = i;
	for (let pass = 0; pass < 6; pass++) {
		const base = pass * 2048;
		const digits = pass < 3 ? lo : hi;
		const shift = (pass % 3) * 11;
		const mask = pass % 3 === 2 ? 0x3ff : 0x7ff;
		let shared = false;
		let sum = 0;
		for (let d = 0; d <= mask; d++) {
			const c = counts[base + d];
			if (c === n) {
				shared = true;
				break;
			}
			counts[base + d] = sum;
			sum += c;
		}
		if (shared) continue;
		for (let i = 0; i < n; i++) {
			const j = order[i];
			next[counts[base + ((digits[j] >>> shift) & mask)]++] = j;
		}
		const swap = order;
		order = next;
		next = swap;
	}

	const result = new Array<T>(n);
	for (let i = 0; i < n; i++) result[i] = items[order[i]];
	return result;
}
