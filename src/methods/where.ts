/**
 * where method - Category A (standalone + method)
 * Filter items by key/value comparison.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, WhereOperator } from '#core';
import { dataGet, operatorForWhere } from '#core/utils.ts';

/**
 * Standalone where function.
 */
export function where<T>(
	items: readonly T[],
	key: string,
	operatorOrValue?: WhereOperator | unknown,
	value?: unknown,
): T[] {
	const predicate = operatorForWhere<T>(key, operatorOrValue, value);
	const result: T[] = [];
	for (let i = 0; i < items.length; i++) {
		if (predicate(items[i], i)) result.push(items[i]);
	}
	return result;
}

export const whereMethod: MethodDefinition<'where'> = {
	name: 'where',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | ((item: T, key: number | string) => boolean),
		operatorOrValue?: WhereOperator | unknown,
		value?: unknown,
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();

		// Fast path: simple key on array-backed collection - use deferred execution
		if (arr && typeof key === 'string' && !key.includes('.')) {
			// where(key, value) - equality check
			if (value === undefined && operatorOrValue !== undefined) {
				return (this as unknown as { _extend: (op: unknown) => CoreCollection<T, CK> })._extend({
					type: 'filter',
					key,
					value: operatorOrValue,
					operator: '==',
					compilable: true,
				});
			}
			// where(key, operator, value)
			if (value !== undefined) {
				const op = (operatorOrValue as string) || '==';
				return (this as unknown as { _extend: (op: unknown) => CoreCollection<T, CK> })._extend({
					type: 'filter',
					key,
					value,
					operator: op,
					compilable: true,
				});
			}
			// where(key) with no value - fall through to filter
		}

		return filterKeepingKeys(this, operatorForWhere<T>(key, operatorOrValue, value));
	},
};

/**
 * Keep the items that pass the predicate. An associative collection keeps its
 * keys; a list is re-indexed. Shared by the where-style filters.
 */
export function filterKeepingKeys<T, CK extends CollectionKind>(
	collection: CoreCollection<T, CK>,
	predicate: (value: T, key: number | string) => boolean,
): CoreCollection<T, CK> {
	const arr = collection.getArrayItems();
	if (arr) {
		const result: T[] = [];
		for (let i = 0; i < arr.length; i++) {
			if (predicate(arr[i], i)) result.push(arr[i]);
		}
		return collection.newInstance(result) as CoreCollection<T, CK>;
	}

	const associative = collection.isAssociative;
	const result: Record<string, T> = {};
	for (const [key, value] of Object.entries(collection.getItems())) {
		if (predicate(value, associative ? key : Number(key))) result[key] = value;
	}
	return (
		associative ? collection.newInstance(result, true) : collection.newInstance(Object.values(result))
	) as CoreCollection<T, CK>;
}

/**
 * The `whereStrict` method filters the collection by a given key/value pair using strict
 * comparison (`===`). Unlike `where`, this method distinguishes between values like `1` and `'1'`.
 *
 * @param key - Property key to check
 * @param value - Value to match with strict equality
 * @returns New collection with matching items
 *
 * @example
 * collect([
 *   { name: 'Jim', age: 27 },
 *   { name: 'Anna', age: '27' },
 *   { name: 'Mark', age: 27 },
 * ])
 *   .whereStrict('age', 27)
 *   .pluck('name')
 *   .all()
 * // → ['Jim', 'Mark']
 *
 * @example Distinguish between null and undefined:
 * collect([
 *   { id: 1, value: null },
 *   { id: 2, value: undefined },
 *   { id: 3, value: 0 },
 * ])
 *   .whereStrict('value', null)
 *   .all()
 * // → [{ id: 1, value: null }]
 *
 * @see {@link where} - Loose equality comparison
 * @see {@link whereIn} - Match against array of values
 *
 * @category Filtering
 */
export const whereStrictMethod: MethodDefinition<'whereStrict'> = {
	name: 'whereStrict',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string, value: unknown): CoreCollection<T, CK> {
		return filterKeepingKeys(this, (item) => dataGet(item, key) === value);
	},
};
