/**
 * intersect methods - set intersection operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { filterKeepingKeys } from './where.ts';

export const intersectMethod: MethodDefinition<'intersect'> = {
	name: 'intersect',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		values: T[] | CoreCollection<T, CollectionKind> | Iterable<T>,
	): CoreCollection<T, CK> {
		// Handle array, collection, or any iterable (including Set)
		let compareValues: T[];
		if (Array.isArray(values)) {
			compareValues = values;
		} else if ('toArray' in values && typeof (values as CoreCollection<T, CollectionKind>).toArray === 'function') {
			compareValues = (values as CoreCollection<T, CollectionKind>).toArray() as T[];
		} else if (Symbol.iterator in values) {
			compareValues = Array.from(values as Iterable<T>);
		} else {
			compareValues = [];
		}

		const compareSet = new Set(compareValues);
		return filterKeepingKeys(this, (item) => compareSet.has(item));
	},
};

export const intersectByKeysMethod: MethodDefinition<'intersectByKeys'> = {
	name: 'intersectByKeys',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		values: Record<string, unknown> | CoreCollection<unknown, CollectionKind>,
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const compareObj =
			'all' in values && typeof (values as CoreCollection<unknown, CollectionKind>).all === 'function'
				? ((values as CoreCollection<unknown, CollectionKind>).all() as Record<string, unknown>)
				: (values as Record<string, unknown>);
		const compareKeys = new Set(Object.keys(compareObj));

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(items)) {
			if (compareKeys.has(key)) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

/**
 * Type for array-like inputs.
 */
type Arrayable<T> = T[] | CoreCollection<T, CollectionKind>;

function arrayableToArray<T>(value: Arrayable<T>): T[] {
	if (Array.isArray(value)) return value;
	return value.toArray() as T[];
}

function collectableToRecord<T>(
	items: Record<string, T> | CoreCollection<T, CollectionKind> | Iterable<T>,
): Record<string, T> {
	if ('all' in items && typeof (items as CoreCollection<T, CollectionKind>).all === 'function') {
		return (items as CoreCollection<T, CollectionKind>).all() as Record<string, T>;
	}
	// Handle generators and other iterables
	if (Symbol.iterator in items && !('all' in items)) {
		const arr = Array.from(items as Iterable<T>);
		const result: Record<string, T> = {};
		for (let i = 0; i < arr.length; i++) {
			result[String(i)] = arr[i];
		}
		return result;
	}
	return items as Record<string, T>;
}

export const intersectUsingMethod: MethodDefinition<'intersectUsing'> = {
	name: 'intersectUsing',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Arrayable<T>,
		callback: (a: T, b: T) => number,
	): CoreCollection<T, CK> {
		const otherValues = arrayableToArray(items);
		return filterKeepingKeys(this, (item) => otherValues.some((other) => callback(item, other) === 0));
	},
};

export const intersectAssocMethod: MethodDefinition<'intersectAssoc'> = {
	name: 'intersectAssoc',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, T> | CoreCollection<T, CollectionKind>,
	): CoreCollection<T, CK> {
		const other = collectableToRecord(items) as Record<string, unknown>;

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(this.getItems())) {
			if (key in other && other[key] === value) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const intersectAssocUsingMethod: MethodDefinition<'intersectAssocUsing'> = {
	name: 'intersectAssocUsing',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, T> | CoreCollection<T, CollectionKind>,
		callback: (a: string, b: string) => number,
	): CoreCollection<T, CK> {
		const other = collectableToRecord(items) as Record<string, unknown>;
		const otherKeys = Object.keys(other);

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(this.getItems())) {
			const matchingKey = otherKeys.find((k) => callback(key, k) === 0);
			if (matchingKey !== undefined && other[matchingKey] === value) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};
