/**
 * chunk method - Category A (standalone + method)
 * Split into chunks of given size.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { lazy } from '#core/method.ts';

/**
 * Standalone chunk function.
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
	if (size <= 0) return [];
	const result: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		result.push(items.slice(i, i + size));
	}
	return result;
}

/**
 * Split a collection into chunks of `size`, shared by `chunk` and `splitIn`.
 *
 * Associative collections keep their keys inside each chunk unless
 * `preserveKeys` is `false`; lists re-index unless it is `true`.
 */
export function chunkCollection<T, CK extends CollectionKind>(
	collection: CoreCollection<T, CK>,
	size: number,
	preserveKeys: boolean = collection.isAssociative,
): CoreCollection<CoreCollection<T, CK>, 'array'> {
	const result: CoreCollection<T, CK>[] = [];
	if (size <= 0) return collection.newInstance(result) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;

	const arr = collection.getArrayItems();
	if (!preserveKeys) {
		const values = arr ?? Object.values(collection.getItems());
		for (let i = 0; i < values.length; i += size) {
			result.push(collection.newInstance(values.slice(i, i + size)) as CoreCollection<T, CK>);
		}
	} else {
		const entries = Object.entries(collection.getItems());
		for (let i = 0; i < entries.length; i += size) {
			const chunkEntries = Object.fromEntries(entries.slice(i, i + size));
			result.push(collection.newInstance(chunkEntries, collection.isAssociative) as CoreCollection<T, CK>);
		}
	}
	return collection.newInstance(result) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
}

export const chunkMethod: MethodDefinition<'chunk'> = {
	name: 'chunk',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy(
		(size: number) =>
			function* (source: Iterable<unknown>) {
				if (size <= 0) return;
				let chunk: unknown[] = [];
				for (const item of source) {
					chunk.push(item);
					if (chunk.length === size) {
						yield chunk;
						chunk = [];
					}
				}
				if (chunk.length > 0) yield chunk;
			},
	)(function chunk<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		size: number,
		preserveKeys?: boolean,
	): CoreCollection<CoreCollection<T, CK>, CK> {
		return chunkCollection(this, size, preserveKeys) as CoreCollection<CoreCollection<T, CK>, CK>;
	}),
};
