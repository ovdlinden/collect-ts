/**
 * partition method - Category A (standalone + method)
 * Partition into two arrays based on predicate.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet, operatorForWhere, useAsCallable } from '#core/utils.ts';

/**
 * Standalone partition function.
 */
export function partition<T>(items: readonly T[], callback: (item: T, index: number) => boolean): [T[], T[]] {
	const pass: T[] = [];
	const fail: T[] = [];
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		if (callback(item, i)) {
			pass.push(item);
		} else {
			fail.push(item);
		}
	}
	return [pass, fail];
}

export const partitionMethod: MethodDefinition<'partition'> = {
	name: 'partition',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback: string | ((item: T, key: number | string) => boolean),
		operatorOrValue?: unknown,
		value?: unknown,
	): [CoreCollection<T, CK>, CoreCollection<T, CK>] {
		// Determine the callback
		let callback: (item: T, key: number | string) => boolean;

		// biome-ignore lint/complexity/noArguments: detect explicit undefined vs omitted
		const argCount = arguments.length;

		if (argCount === 1 && useAsCallable(keyOrCallback)) {
			// Direct callback
			callback = keyOrCallback as (item: T, key: number | string) => boolean;
		} else if (typeof keyOrCallback === 'string') {
			if (argCount === 1) {
				// Truthy check: partition('active')
				callback = (item: T) => Boolean(dataGet(item, keyOrCallback));
			} else {
				// Key-operator-value or key-value
				callback = operatorForWhere<T>(keyOrCallback, operatorOrValue, value);
			}
		} else {
			callback = keyOrCallback as (item: T, key: number | string) => boolean;
		}

		const arr = this.getArrayItems();
		if (arr) {
			const pass: T[] = [];
			const fail: T[] = [];
			for (let i = 0; i < arr.length; i++) {
				(callback(arr[i], i) ? pass : fail).push(arr[i]);
			}
			return [this.newInstance(pass) as CoreCollection<T, CK>, this.newInstance(fail) as CoreCollection<T, CK>];
		}

		// An associative collection keeps its keys on both sides; a list is re-indexed.
		const associative = this.isAssociative;
		const pass: Record<string, T> = {};
		const fail: Record<string, T> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			(callback(item, associative ? key : Number(key)) ? pass : fail)[key] = item;
		}
		const wrap = (items: Record<string, T>) =>
			(associative ? this.newInstance(items, true) : this.newInstance(Object.values(items))) as CoreCollection<T, CK>;
		return [wrap(pass), wrap(fail)];
	},
};
