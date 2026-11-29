/**
 * sortBy method - Category A (standalone + method)
 * Sort by key or callback.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { sortItemsBy } from '#core/arrayUtils.ts';
import { valueRetriever } from '#core/utils.ts';

/**
 * Standalone sortBy function.
 */
export function sortBy<T>(items: readonly T[], key: keyof T | ((item: T) => unknown)): T[] {
	const getValue = typeof key === 'function' ? key : (item: T) => (item as Record<string, unknown>)[key as string];
	return sortItemsBy(items, (item) => getValue(item), false);
}

/**
 * Sort a collection's values by key or callback. Each sort key is read once, in order,
 * and undefined items go last, as Array.prototype.sort puts them. The result is a list.
 */
function sortCollectionBy<T, CK extends CollectionKind>(
	collection: CoreCollection<T, CK>,
	key: ValueRetriever<T, unknown>,
	descending: boolean,
): CoreCollection<T, CK> {
	const items = collection.getArrayItems() ?? Object.values(collection.getItems());
	return collection.newInstance(sortItemsBy(items, valueRetriever<T, unknown>(key), descending)) as CoreCollection<
		T,
		CK
	>;
}

export const sortByMethod: MethodDefinition<'sortBy'> = {
	name: 'sortBy',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: ValueRetriever<T, unknown>,
		_options?: number,
		descending = false,
	): CoreCollection<T, CK> {
		return sortCollectionBy(this, key, descending);
	},
};

export const sortByDescMethod: MethodDefinition<'sortByDesc'> = {
	name: 'sortByDesc',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: ValueRetriever<T, unknown>,
	): CoreCollection<T, CK> {
		return sortCollectionBy(this, key, true);
	},
};
