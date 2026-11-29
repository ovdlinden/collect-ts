/**
 * sort methods - sorting operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { sortItemsByKeys } from '#core/arrayUtils.ts';

export const sortMethod: MethodDefinition<'sort'> = {
	name: 'sort',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback?: (a: T, b: T) => number,
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();

		if (!callback) {
			// Same `<` / `>` order as before; all-number values take the radix sort
			const values = arr ?? Object.values(this.getItems());
			return this.newInstance(sortItemsByKeys(values, values, false)) as CoreCollection<T, CK>;
		}

		const items = arr ? [...arr] : Object.values(this.getItems());
		items.sort(callback);
		return this.newInstance(items) as CoreCollection<T, CK>;
	},
};

export const sortDescMethod: MethodDefinition<'sortDesc'> = {
	name: 'sortDesc',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<T, CK> {
		const values = this.getArrayItems() ?? Object.values(this.getItems());
		return this.newInstance(sortItemsByKeys(values, values, true)) as CoreCollection<T, CK>;
	},
};

export const sortKeysMethod: MethodDefinition<'sortKeys'> = {
	name: 'sortKeys',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<T, CK> {
		const items = this.getItems();
		const sortedKeys = Object.keys(items).sort();
		const result: Record<string, T> = {};

		for (const key of sortedKeys) {
			result[key] = items[key];
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const sortKeysDescMethod: MethodDefinition<'sortKeysDesc'> = {
	name: 'sortKeysDesc',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<T, CK> {
		const items = this.getItems();
		const sortedKeys = Object.keys(items).sort().reverse();
		const result: Record<string, T> = {};

		for (const key of sortedKeys) {
			result[key] = items[key];
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const sortKeysUsingMethod: MethodDefinition<'sortKeysUsing'> = {
	name: 'sortKeysUsing',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (a: string, b: string) => number,
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const entries = Object.entries(items);
		entries.sort(([a], [b]) => callback(a, b));

		const result: Record<string, T> = {};
		for (const [key, value] of entries) {
			result[key] = value;
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};
