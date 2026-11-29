/**
 * avg/average method - Category A (standalone + method)
 * Average of items or extracted values.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { valueRetriever } from '#core/utils.ts';

/**
 * Standalone avg function.
 */
export function avg(items: readonly number[]): number | null;
export function avg<T>(items: readonly T[], key: keyof T | ((item: T) => number)): number | null;
export function avg<T>(items: readonly T[], key?: keyof T | ((item: T) => number)): number | null {
	if (items.length === 0) return null;

	if (!key) {
		let total = 0;
		for (let i = 0; i < items.length; i++) {
			total += items[i] as number;
		}
		return total / items.length;
	}

	const getValue = typeof key === 'function' ? key : (item: T) => (item as Record<string, number>)[key as string];
	let total = 0;
	for (let i = 0; i < items.length; i++) {
		total += getValue(items[i]) || 0;
	}
	return total / items.length;
}

export const avgMethod: MethodDefinition<'avg'> = {
	name: 'avg',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key?: ValueRetriever<T, number>): number | null {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (items.length === 0) return null;

		if (!key) {
			let total = 0;
			let count = 0;
			for (let i = 0; i < items.length; i++) {
				const val = items[i] as number;
				if (typeof val === 'number' && !Number.isNaN(val)) {
					total += val;
					count++;
				}
			}
			return count === 0 ? null : total / count;
		}

		// Hot path: a plain property name, read inline instead of through a retriever call.
		// It counts every number and checks NaN once at the end: only a NaN value (or
		// Infinity - Infinity) gives a NaN total, and then the exact loop below decides.
		if (typeof key === 'string' && !key.includes('.')) {
			let total = 0;
			let count = 0;
			for (let i = 0; i < items.length; i++) {
				const item = items[i];
				if (typeof item !== 'object' || item === null) continue;
				const val = (item as Record<string, unknown>)[key];
				if (typeof val === 'number') {
					total += val;
					count++;
				}
			}
			if (!Number.isNaN(total)) return count === 0 ? null : total / count;
		}

		const getValue = valueRetriever<T, number>(key);
		let total = 0;
		let count = 0;
		for (let i = 0; i < items.length; i++) {
			const val = getValue(items[i], i);
			if (typeof val === 'number' && !Number.isNaN(val)) {
				total += val;
				count++;
			}
		}
		return count === 0 ? null : total / count;
	},
};

export const averageMethod: MethodDefinition<'average'> = {
	...avgMethod,
	name: 'average',
};
