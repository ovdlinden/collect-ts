/**
 * reject method - Category A (standalone + method)
 * Inverse of filter - removes items matching the predicate.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { lazy } from '#core/method.ts';
import { useAsCallable } from '#core/utils.ts';

/**
 * Standalone reject function.
 * Returns items that do NOT match the predicate.
 */
export function reject<T>(items: readonly T[], callback?: (value: T, index: number) => boolean): T[] {
	const cb = callback ?? Boolean;
	const result: T[] = [];
	for (let i = 0; i < items.length; i++) {
		if (!cb(items[i], i)) result.push(items[i]);
	}
	return result;
}

/**
 * Method implementation with lazy dispatch attached.
 */
const rejectFn = /* @__PURE__ */ lazy(
	// Lazy transform for LazyCollection
	(predicate?: (item: unknown, i: number) => boolean) =>
		function* (source: Iterable<unknown>) {
			let i = 0;
			for (const item of source) {
				if (predicate ? !predicate(item, i++) : !item) yield item;
			}
		},
	// The same step in push form
	(predicate?: (item: unknown, i: number) => boolean) => (downstream) => {
		let i = 0;
		return (item) => ((predicate ? !predicate(item, i++) : !item) ? downstream(item) : true);
	},
)(function reject<T, CK extends CollectionKind>(
	this: CoreCollection<T, CK>,
	callback?: T | ((value: T, key: number | string) => boolean),
): CoreCollection<T, CK> {
	const isCallable = useAsCallable(callback);
	const arr = this.getArrayItems();

	if (arr) {
		if (callback === undefined) {
			// No callback: reject truthy values
			return this.newInstance(arr.filter((v) => !v)) as CoreCollection<T, CK>;
		}

		if (!isCallable) {
			// Value-based: reject items equal to the value (loose comparison)
			// biome-ignore lint/suspicious/noDoubleEquals: Laravel's reject() compares values loosely
			return this.newInstance(arr.filter((v) => v != callback)) as CoreCollection<T, CK>;
		}

		// Callback-based
		const cb = callback as (value: T, key: number | string) => boolean;
		const result: T[] = [];
		for (let i = 0; i < arr.length; i++) {
			if (!cb(arr[i], i)) result.push(arr[i]);
		}
		return this.newInstance(result) as CoreCollection<T, CK>;
	}

	// Object path
	const items = this.getItems();
	const result: Record<string, T> = {};
	for (const [key, value] of Object.entries(items)) {
		if (callback === undefined) {
			if (!value) result[key] = value;
		} else if (!isCallable) {
			// biome-ignore lint/suspicious/noDoubleEquals: Laravel's reject() compares values loosely
			if (value != callback) result[key] = value;
		} else {
			const cb = callback as (value: T, key: number | string) => boolean;
			if (!cb(value, key)) result[key] = value;
		}
	}
	return this.newInstance(result, true) as CoreCollection<T, CK>;
});

export const rejectMethod: MethodDefinition<'reject'> = {
	name: 'reject',
	chainable: true,
	fn: rejectFn,
};
