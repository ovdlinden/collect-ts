/**
 * chunkBy/chunkWhile/collapseWithKeys methods - advanced chunking.
 */

import {
	type CollectionKind,
	type CoreCollection,
	isCollection,
	isPlainObject,
	type MethodDefinition,
	type ValueRetriever,
} from '#core';
import { valueRetriever } from '#core/utils.ts';

/**
 * The `chunkWhile` method breaks the collection into multiple, smaller collections
 * based on the evaluation of the given callback.
 *
 * @param callback - Function that returns true to continue the current chunk
 * @returns Collection of collections
 *
 * @example Group consecutive ascending numbers:
 * collect([1, 2, 3, 5, 6, 10])
 *     .chunkWhile((value, key, chunk) =>
 *         chunk.last() === value - 1
 *     )
 *     .toArray()
 * // → [[1, 2, 3], [5, 6], [10]]
 *
 * @example Group by first letter:
 * collect(['apple', 'apricot', 'banana', 'berry'])
 *     .chunkWhile((value, key, chunk) =>
 *         chunk.first()?.[0] === value[0]
 *     )
 *     .toArray()
 * // → [['apple', 'apricot'], ['banana', 'berry']]
 *
 * @see {@link chunk} - Fixed-size chunks
 * @see {@link groupBy} - Group by key/callback
 *
 * @category Grouping
 */
export const chunkWhileMethod: MethodDefinition<'chunkWhile'> = {
	name: 'chunkWhile',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: string, chunk: CoreCollection<T, CK>) => boolean,
	): CoreCollection<CoreCollection<T, CK>, 'array'> {
		const items = this.getItems();
		const entries = Object.entries(items);

		if (entries.length === 0) {
			return this.newInstance([]) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
		}

		const chunks: CoreCollection<T, CK>[] = [];
		let currentChunk: Record<string, T> = {};

		for (const [key, value] of entries) {
			const currentCollection = this.newInstance(currentChunk, true) as CoreCollection<T, CK>;
			const chunkIsEmpty = Object.keys(currentChunk).length === 0;

			if (chunkIsEmpty || callback(value, key, currentCollection)) {
				currentChunk[key] = value;
			} else {
				chunks.push(this.newInstance(currentChunk, true) as CoreCollection<T, CK>);
				currentChunk = { [key]: value };
			}
		}

		chunks.push(this.newInstance(currentChunk, true) as CoreCollection<T, CK>);
		return this.newInstance(chunks, false) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
	},
};

/**
 * The `collapseWithKeys` method collapses a collection of arrays into a single, flat
 * collection while preserving the original keys.
 *
 * @returns Flattened collection with preserved keys
 *
 * @example
 * collect({
 *   a: { x: 1 },
 *   b: { y: 2 },
 * })
 *   .collapseWithKeys()
 *   .all()
 * // → { x: 1, y: 2 }
 *
 * @see {@link collapse} - Collapse without preserving keys
 * @see {@link flatten} - Flatten nested structures
 *
 * @category Transforming
 */
export const collapseWithKeysMethod: MethodDefinition<'collapseWithKeys'> = {
	name: 'collapseWithKeys',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<unknown, 'assoc'> {
		// Laravel's array_replace over every array or collection item: later keys
		// overwrite earlier ones and other items are skipped.
		const result: Record<string, unknown> = {};
		let allLists = true;
		let merged = 0;

		for (const value of Object.values(this.getItems())) {
			let source: unknown = value;
			if (isCollection(value)) {
				source = (value as unknown as { all(): unknown }).all();
			}
			if (Array.isArray(source)) {
				source.forEach((item, index) => {
					result[String(index)] = item;
				});
			} else if (isPlainObject<unknown>(source)) {
				Object.assign(result, source);
				allLists = false;
			} else {
				continue;
			}
			merged++;
		}

		// Merging only lists yields sequential keys, which is a list again
		if (merged > 0 && allLists) {
			return this.newInstance(Object.values(result), false) as unknown as CoreCollection<unknown, 'assoc'>;
		}
		return this.newInstance(result, true) as unknown as CoreCollection<unknown, 'assoc'>;
	},
};

/**
 * Split the collection into chunks of adjacent items that share the same value
 * for a key or callback. Unlike groupBy, equal values that are not adjacent land
 * in separate chunks.
 */
export const chunkByMethod: MethodDefinition<'chunkBy'> = {
	name: 'chunkBy',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback: ValueRetriever<T, unknown>,
		preserveKeys = false,
	): CoreCollection<CoreCollection<T, CK>, 'array'> {
		const retrieve = valueRetriever<T, unknown>(keyOrCallback);
		const chunks: CoreCollection<T, CK>[] = [];
		let chunk: [string, T][] = [];
		let previous: unknown;

		const flush = () => {
			if (chunk.length === 0) return;
			const items = preserveKeys ? Object.fromEntries(chunk) : chunk.map(([, value]) => value);
			chunks.push(this.newInstance(items, preserveKeys) as CoreCollection<T, CK>);
		};

		for (const [key, value] of Object.entries(this.getItems())) {
			const current = retrieve(value, key);
			if (chunk.length > 0 && current !== previous) {
				flush();
				chunk = [];
			}
			chunk.push([key, value]);
			previous = current;
		}
		flush();

		return this.newInstance(chunks, false) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
	},
};
