/**
 * getOrPut/select methods - conditional retrieval and selection.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';
import { putItem } from './put.ts';

export const getOrPutMethod: MethodDefinition<'getOrPut'> = {
	name: 'getOrPut',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | number | null,
		value: T | (() => T) | null,
	): T {
		const k = key === null ? '' : String(key);
		const items = this.getItems();

		if (Object.hasOwn(items, k)) {
			return items[k];
		}

		// Stored through put so a list changes shape the same way; a null key is kept under ""
		const resolvedValue = (typeof value === 'function' ? (value as () => T)() : value) as T;
		putItem.call(this, k, resolvedValue);
		return resolvedValue;
	},
};

export const selectMethod: MethodDefinition<'select'> = {
	name: 'select',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keys: (string | number)[] | CoreCollection<string | number, CollectionKind> | null,
	): CoreCollection<Partial<T>, CK> {
		if (keys === null) {
			return this as unknown as CoreCollection<Partial<T>, CK>;
		}

		const keysArray = (Array.isArray(keys) ? keys : Object.values(keys.all())).map(String);
		const pick = (item: T): Partial<T> => {
			const selected: Partial<T> = {};
			for (const key of keysArray) {
				const value = dataGet(item, key);
				if (value !== undefined) {
					(selected as Record<string, unknown>)[key] = value;
				}
			}
			return selected;
		};

		const arr = this.getArrayItems();
		if (arr) {
			return this.newInstance(arr.map(pick)) as unknown as CoreCollection<Partial<T>, CK>;
		}
		const result: Record<string, Partial<T>> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			result[key] = pick(item);
		}
		return (this.isAssociative
			? this.newInstance(result, true)
			: this.newInstance(Object.values(result))) as unknown as CoreCollection<Partial<T>, CK>;
	},
};
