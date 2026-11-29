/**
 * after/before methods - find neighboring items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { searchPosition } from './search.ts';

/** The item `offset` positions away from the first match, or null. */
function neighbour<T>(
	collection: CoreCollection<T, CollectionKind>,
	value: T | ((value: T, key: number | string) => boolean),
	strict: boolean,
	offset: number,
): T | null {
	const { position, items } = searchPosition(collection, value, strict);
	if (position === -1) return null;
	return items[position + offset] ?? null;
}

export const afterMethod: MethodDefinition<'after'> = {
	name: 'after',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: number | string) => boolean),
		strict = false,
	): T | null {
		return neighbour(this, value, strict, 1);
	},
};

export const beforeMethod: MethodDefinition<'before'> = {
	name: 'before',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: number | string) => boolean),
		strict = false,
	): T | null {
		return neighbour(this, value, strict, -1);
	},
};
