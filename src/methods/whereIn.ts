/**
 * whereIn/whereNotIn methods - Category A (standalone + method)
 * Filter items where key value is in/not in a set.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

/**
 * Standalone whereIn function.
 */
export function whereIn<T>(items: readonly T[], key: string, values: readonly unknown[]): T[] {
	const set = new Set(values);
	const result: T[] = [];
	for (let i = 0; i < items.length; i++) {
		if (set.has(dataGet(items[i], key))) result.push(items[i]);
	}
	return result;
}

/**
 * Standalone whereNotIn function.
 */
export function whereNotIn<T>(items: readonly T[], key: string, values: readonly unknown[]): T[] {
	const set = new Set(values);
	const result: T[] = [];
	for (let i = 0; i < items.length; i++) {
		if (!set.has(dataGet(items[i], key))) result.push(items[i]);
	}
	return result;
}

/**
 * Keep (`include`) or drop the items whose `key` value is in `values`, with
 * loose or strict comparison. Keys survive on an associative collection.
 */
export function filterWhereIn<T, CK extends CollectionKind>(
	collection: CoreCollection<T, CK>,
	key: string,
	values: readonly unknown[],
	strict: boolean,
	include: boolean,
): CoreCollection<T, CK> {
	// biome-ignore lint/suspicious/noDoubleEquals: Laravel uses loose comparison
	const matches = (a: unknown, b: unknown) => (strict ? a === b : a == b);
	return filterKeepingKeys(collection, (item) => {
		const retrieved = dataGet(item, key);
		return values.some((v) => matches(v, retrieved)) === include;
	});
}

export const whereInMethod: MethodDefinition<'whereIn'> = {
	name: 'whereIn',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string,
		values: readonly unknown[],
		strict = false,
	): CoreCollection<T, CK> {
		return filterWhereIn(this, key, values, strict, true);
	},
};

export const whereNotInMethod: MethodDefinition<'whereNotIn'> = {
	name: 'whereNotIn',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string,
		values: readonly unknown[],
		strict = false,
	): CoreCollection<T, CK> {
		return filterWhereIn(this, key, values, strict, false);
	},
};
