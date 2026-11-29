/**
 * Full-featured collect(): CoreCollection with every method attached and proxy wrapping.
 *
 * Importing this module attaches all methods to CoreCollection.prototype. For a
 * tree-shaken collection with only the methods you use, see createCollection().
 */

import { allMethods } from '../methods/index.js';
import type { AsyncCollectFunction, CollectFunction, LazyCollectFunction, ProxiedCollection } from './api.js';
import { CoreCollection, collectionMacros } from './Collection.js';
import { extendCollection } from './createCollection.js';
import { asyncLazy, asyncStatics, lazy, lazyStatics, setCollectFn } from './LazyCollection.js';
import { wrapWithProxy } from './proxy.js';
import type { CollectInput, CollectionKind } from './types.js';

extendCollection(allMethods);

/** Shared macro registry accessor */
export function getMacro(name: string): ((...args: unknown[]) => unknown) | undefined {
	return collectionMacros.get(name);
}

function collectImpl<T>(
	items?: CollectInput<T> | CoreCollection<T, CollectionKind>,
	isAssociative?: boolean,
): ProxiedCollection<T, CollectionKind> {
	const collection = new CoreCollection<T, CollectionKind>(items, isAssociative);
	return wrapWithProxy(
		collection,
		getMacro,
		collectImpl as (items: unknown) => CoreCollection<unknown, CollectionKind>,
	) as unknown as ProxiedCollection<T, CollectionKind>;
}

/**
 * Create a Collection from an array, object, iterable or generator.
 *
 * `collect.lazy()` and `collect.async()` create lazy and async lazy collections.
 */
export const collect: CollectFunction = Object.assign(collectImpl, {
	lazy: Object.assign(lazy, lazyStatics) as unknown as LazyCollectFunction,
	async: Object.assign(asyncLazy, asyncStatics) as unknown as AsyncCollectFunction,
}) as unknown as CollectFunction;

/**
 * Convert any value to an array.
 */
export function toArray<T>(value: T[] | Iterable<T> | CoreCollection<T, CollectionKind>): T[] {
	if (Array.isArray(value)) return value;
	if (value instanceof CoreCollection) return Object.values(value.all());
	return Array.from(value);
}

// Lazy collections materialise through collect()
setCollectFn(collectImpl as unknown as Parameters<typeof setCollectFn>[0]);
