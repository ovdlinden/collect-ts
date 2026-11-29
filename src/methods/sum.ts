/**
 * sum method - Category A (standalone + method)
 * Sum of items or extracted values.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { terminal } from '#core/method.ts';
import { valueRetriever } from '#core/utils.ts';

/**
 * Standalone sum function.
 */
export function sum(items: readonly number[]): number;
export function sum<T>(items: readonly T[], key: keyof T | ((item: T) => number)): number;
export function sum<T>(items: readonly T[], key?: keyof T | ((item: T) => number)): number {
	if (!key) {
		let total = 0;
		for (let i = 0; i < items.length; i++) {
			total += items[i] as number;
		}
		return total;
	}

	const getValue = typeof key === 'function' ? key : (item: T) => (item as Record<string, number>)[key as string];
	let total = 0;
	for (let i = 0; i < items.length; i++) {
		total += getValue(items[i]) || 0;
	}
	return total;
}

/**
 * Method implementation with terminal dispatch attached.
 * Terminal methods materialize the lazy collection before executing.
 */
const sumFn = /* @__PURE__ */ terminal(function sum<T, CK extends CollectionKind>(
	this: CoreCollection<T, CK>,
	key?: ValueRetriever<T, number>,
): number {
	const arr = this.getArrayItems();
	const items = arr ?? Object.values(this.getItems());

	if (!key) {
		let total = 0;
		for (let i = 0; i < items.length; i++) {
			const val = items[i];
			// Only sum actual numbers, skip NaN and non-numbers
			if (typeof val === 'number' && !Number.isNaN(val)) {
				total += val;
			}
		}
		return total;
	}

	// Hot path: a plain property name, read inline instead of through a retriever call.
	// It adds every number and checks NaN once at the end: only a NaN value (or
	// Infinity - Infinity) gives a NaN total, and then the exact loop below decides.
	if (typeof key === 'string' && !key.includes('.')) {
		let total = 0;
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (typeof item !== 'object' || item === null) continue;
			const val = (item as Record<string, unknown>)[key];
			if (typeof val === 'number') total += val;
		}
		if (!Number.isNaN(total)) return total;
	}

	const getValue = valueRetriever<T, number>(key);
	let total = 0;
	for (let i = 0; i < items.length; i++) {
		const val = getValue(items[i], i);
		// Only sum actual numbers, skip NaN and non-numbers
		if (typeof val === 'number' && !Number.isNaN(val)) {
			total += val;
		}
	}
	return total;
});

export const sumMethod: MethodDefinition<'sum'> = {
	name: 'sum',
	chainable: false,
	fn: sumFn,
};
