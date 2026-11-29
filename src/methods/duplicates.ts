/**
 * duplicates method - find duplicate items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { valueRetriever } from '#core/utils.ts';
import { containsStrictMethod } from './containsOneItem.ts';
import { looseSet } from './unique.ts';

export const duplicatesMethod: MethodDefinition<'duplicates'> = {
	name: 'duplicates',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback?: ValueRetriever<T, unknown>,
		strict = false,
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const retriever = valueRetriever(callback);
		const result: Record<string, T> = {};

		const seen = strict ? new Set<unknown>() : looseSet();
		for (const [key, value] of Object.entries(items)) {
			const id = retriever(value, key);
			if (seen.has(id)) {
				result[key] = value;
			} else {
				seen.add(id);
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const doesntContainStrictMethod: MethodDefinition<'doesntContainStrict'> = {
	name: 'doesntContainStrict',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrValue: T | string | ((value: T, key: string) => boolean),
		value?: T,
	): boolean {
		// Call containsStrict's implementation directly, so this works without it attached
		return !containsStrictMethod.fn.call(this, keyOrValue, value);
	},
};
