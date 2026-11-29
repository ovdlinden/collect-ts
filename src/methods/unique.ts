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
	return new LooseSet();
}

class LooseSet {
	#exact = new Set<unknown>();
	#numbers = new Set<number>();
	// Numeric values of the strings added, only computed once a number or boolean is
	// looked up: until then no string needs one
	#numericStrings: Set<number> | null = null;
	#bigints: bigint[] = [];
	#nullish = false;
	// Whether a number, boolean or BigInt was added (a string can then equal it loosely)
	#hasNonStrings = false;
	// Whether a string or BigInt was added (a number can then equal it loosely)
	#hasNonNumbers = false;

	has(value: unknown): boolean {
		// Hot paths: nothing added so far can be loosely equal without being identical
		if (typeof value === 'string' && !this.#hasNonStrings) return this.#exact.has(value);
		if (typeof value === 'number' && !this.#hasNonNumbers) return this.#numbers.has(value);
		return this.#hasLoose(value);
	}

	#hasLoose(value: unknown): boolean {
		if (value === null || value === undefined) return this.#nullish;
		if (typeof value === 'string') {
			if (this.#bigints.length > 0 && this.#matchesBigint(value)) return true;
			return this.#exact.has(value) || (this.#numbers.size > 0 && this.#numbers.has(Number(value)));
		}
		if (typeof value === 'number' || typeof value === 'boolean') {
			if (this.#bigints.length > 0 && this.#matchesBigint(value)) return true;
			const n = Number(value);
			return this.#numbers.has(n) || this.#parsedStrings().has(n);
		}
		if (typeof value === 'bigint') return this.#matchesPrimitive(value);
		if (this.#bigints.length > 0 && typeof value !== 'object' && this.#matchesBigint(value)) return true;
		return this.#exact.has(value);
	}

	add(value: unknown): void {
		if (typeof value === 'string') {
			this.#exact.add(value);
			this.#hasNonNumbers = true;
			if (this.#numericStrings) this.#addNumericString(value);
		} else if (typeof value === 'number') {
			if (!Number.isNaN(value)) this.#numbers.add(value);
			this.#hasNonStrings = true;
		} else if (value === null || value === undefined) {
			this.#nullish = true;
		} else if (typeof value === 'boolean') {
			this.#numbers.add(Number(value));
			this.#hasNonStrings = true;
		} else if (typeof value === 'bigint') {
			this.#bigints.push(value);
			this.#hasNonStrings = true;
			this.#hasNonNumbers = true;
		} else {
			this.#exact.add(value);
		}
	}

	#parsedStrings(): Set<number> {
		if (!this.#numericStrings) {
			this.#numericStrings = new Set();
			for (const s of this.#exact) if (typeof s === 'string') this.#addNumericString(s);
		}
		return this.#numericStrings;
	}

	#addNumericString(s: string): void {
		const n = Number(s);
		if (!Number.isNaN(n)) this.#numericStrings?.add(n);
	}

	#matchesBigint(value: unknown): boolean {
		// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
		return this.#bigints.some((b) => b == value);
	}

	/** Whether any primitive added so far is loosely equal to a BigInt. */
	#matchesPrimitive(value: unknown): boolean {
		// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
		for (const n of this.#numbers) if (n == value) return true;
		// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
		for (const s of this.#exact) if (typeof s === 'string' && s == value) return true;
		return this.#matchesBigint(value);
	}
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

/** The value unique() compares: the item itself, or its plain property `key`. */
function uniqueId(item: unknown, key: string | undefined): unknown {
	if (!key) return item;
	return typeof item === 'object' && item !== null ? (item as Record<string, unknown>)[key] : undefined;
}

/**
 * unique() on a list. Strings compare loosely exactly as a Set compares them, and so do
 * numbers (except NaN, which equals nothing and is always kept), so while every value
 * has the type of the first a plain Set does the work. The first value of another type
 * hands what was seen to a looseSet, which takes over from there.
 */
function uniqueList<T>(items: readonly T[], key: string | undefined): T[] {
	const result: T[] = [];
	const plain = new Set<unknown>();
	let i = 0;
	const firstType = items.length > 0 ? typeof uniqueId(items[0], key) : undefined;
	if (firstType === 'string') {
		for (; i < items.length; i++) {
			const id = uniqueId(items[i], key);
			if (typeof id !== 'string') break;
			if (!plain.has(id)) {
				plain.add(id);
				result.push(items[i]);
			}
		}
	} else if (firstType === 'number') {
		for (; i < items.length; i++) {
			const id = uniqueId(items[i], key);
			if (typeof id !== 'number') break;
			if (Number.isNaN(id)) {
				result.push(items[i]);
			} else if (!plain.has(id)) {
				plain.add(id);
				result.push(items[i]);
			}
		}
	}
	if (i === items.length) return result;

	const seen = looseSet();
	for (const id of plain) seen.add(id);
	for (; i < items.length; i++) {
		const id = uniqueId(items[i], key);
		if (!seen.has(id)) {
			seen.add(id);
			result.push(items[i]);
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
		const arr = this.getArrayItems();

		// Hot path: a list by value or by a plain property name, without a callback per item
		if (arr && (!key || (typeof key === 'string' && !key.includes('.')))) {
			return this.newInstance(uniqueList(arr, key as string | undefined)) as CoreCollection<T, CK>;
		}

		const seen = looseSet();
		const getValue = valueRetriever<T, unknown>(key || undefined);
		return filterKeepingKeys(this, (item, k) => {
			const id = getValue(item, k);
			if (seen.has(id)) return false;
			seen.add(id);
			return true;
		});
	},
};
