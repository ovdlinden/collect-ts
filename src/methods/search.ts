/**
 * search/value methods - find items and values.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

/**
 * Position of the first item matching a value (loose or strict) or a callback, or -1.
 * Callbacks get numeric keys on lists and string keys on associative collections.
 */
export function searchPosition<T>(
	collection: CoreCollection<T, CollectionKind>,
	value: T | ((item: T, key: number | string) => boolean),
	strict = false,
): { position: number; keys: (string | number)[]; items: T[] } {
	const arr = collection.getArrayItems();
	const items = arr ?? Object.values(collection.getItems());
	const keys: (string | number)[] = arr ? items.map((_, i) => i) : Object.keys(collection.getItems());

	for (let i = 0; i < items.length; i++) {
		if (typeof value === 'function') {
			if ((value as (item: T, key: number | string) => boolean)(items[i], keys[i])) return { position: i, keys, items };
		} else {
			// biome-ignore lint/suspicious/noDoubleEquals: Laravel loose comparison
			if (strict ? items[i] === value : items[i] == value) return { position: i, keys, items };
		}
	}
	return { position: -1, keys, items };
}

export const searchMethod: MethodDefinition<'search'> = {
	name: 'search',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((item: T, key: number | string) => boolean),
		strict = false,
	): string | number | false {
		const { position, keys } = searchPosition(this, value, strict);
		return position === -1 ? false : keys[position];
	},
};

export const valueMethod: MethodDefinition<'value'> = {
	name: 'value',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string, defaultValue?: unknown): unknown {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		const resolveDefault = () =>
			typeof defaultValue === 'function' ? (defaultValue as () => unknown)() : defaultValue;

		if (items.length === 0) {
			return resolveDefault();
		}

		const value = dataGet(items[0], key);
		return value !== undefined ? value : resolveDefault();
	},
};
