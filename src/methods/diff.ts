/**
 * diff methods - set difference operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { filterKeepingKeys } from './where.ts';

export const diffMethod: MethodDefinition<'diff'> = {
	name: 'diff',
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
		return filterKeepingKeys(this, (item) => !compareSet.has(item));
	},
};

export const diffKeysMethod: MethodDefinition<'diffKeys'> = {
	name: 'diffKeys',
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
			if (!compareKeys.has(key)) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const diffAssocMethod: MethodDefinition<'diffAssoc'> = {
	name: 'diffAssoc',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		values: Record<string, T> | CoreCollection<T, CollectionKind>,
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const compareItems =
			'all' in values && typeof (values as CoreCollection<T, CollectionKind>).all === 'function'
				? ((values as CoreCollection<T, CollectionKind>).all() as Record<string, T>)
				: (values as Record<string, T>);

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(items)) {
			if (!(key in compareItems) || compareItems[key] !== value) {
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

function collectableToRecord<T>(items: Record<string, T> | CoreCollection<T, CollectionKind>): Record<string, T> {
	if ('all' in items && typeof (items as CoreCollection<T, CollectionKind>).all === 'function') {
		return (items as CoreCollection<T, CollectionKind>).all() as Record<string, T>;
	}
	return items as Record<string, T>;
}

export const diffUsingMethod: MethodDefinition<'diffUsing'> = {
	name: 'diffUsing',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Arrayable<T>,
		callback: (a: T, b: T) => number,
	): CoreCollection<T, CK> {
		const otherValues = arrayableToArray(items);
		return filterKeepingKeys(this, (item) => !otherValues.some((other) => callback(item, other) === 0));
	},
};

export const diffKeysUsingMethod: MethodDefinition<'diffKeysUsing'> = {
	name: 'diffKeysUsing',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, unknown> | CoreCollection<unknown, CollectionKind>,
		callback: (a: string, b: string) => number,
	): CoreCollection<T, CK> {
		const compareObj =
			'all' in items && typeof (items as CoreCollection<unknown, CollectionKind>).all === 'function'
				? ((items as CoreCollection<unknown, CollectionKind>).all() as Record<string, unknown>)
				: (items as Record<string, unknown>);
		const otherKeys = Object.keys(compareObj);

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(this.getItems())) {
			if (!otherKeys.some((other) => callback(key, other) === 0)) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const diffAssocUsingMethod: MethodDefinition<'diffAssocUsing'> = {
	name: 'diffAssocUsing',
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
			if (!matchingKey || other[matchingKey] !== value) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};
