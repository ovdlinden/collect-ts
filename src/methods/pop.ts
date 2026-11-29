/**
 * pop/shift methods - remove items from ends.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const popMethod: MethodDefinition<'pop'> = {
	name: 'pop',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, count?: number): T | CoreCollection<T, CK> | null {
		// When count < 1, return empty collection
		if (count !== undefined && count < 1) {
			return this.newInstance([]) as CoreCollection<T, CK>;
		}

		const arr = this.getArrayItems();
		const items = arr ?? this.getItems();
		const keys: string[] = arr ? [] : Object.keys(items);

		// Empty collection handling
		if (arr ? arr.length === 0 : keys.length === 0) {
			return count === undefined || count === 1 ? null : (this.newInstance([]) as CoreCollection<T, CK>);
		}

		// Single item (default behavior)
		if (count === undefined || count === 1) {
			if (arr) {
				return arr.pop() ?? null;
			}
			const lastKey = keys[keys.length - 1];
			const value = items[lastKey as keyof typeof items];
			delete items[lastKey as keyof typeof items];
			return value as T;
		}

		// Multiple items - return Collection
		if (arr) {
			const removed = arr.splice(-count, count);
			return this.newInstance(removed) as CoreCollection<T, CK>;
		}

		const result: T[] = [];
		const keysArray = keys;
		const toRemove = Math.min(count, keysArray.length);
		const keysToRemove = keysArray.slice(-toRemove);
		for (const key of keysToRemove) {
			result.push(items[key as keyof typeof items] as T);
			delete items[key as keyof typeof items];
		}
		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};

export const shiftMethod: MethodDefinition<'shift'> = {
	name: 'shift',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, count?: number): T | CoreCollection<T, CK> | null {
		// When count < 0, throw error
		if (count !== undefined && count < 0) {
			throw new Error('Number of shifted items may not be less than zero.');
		}

		// When count === 0, return empty collection
		if (count === 0) {
			return this.newInstance([]) as CoreCollection<T, CK>;
		}

		const arr = this.getArrayItems();
		const items = arr ?? this.getItems();
		const keys: string[] = arr ? [] : Object.keys(items);

		// Empty collection handling
		if (arr ? arr.length === 0 : keys.length === 0) {
			return count === undefined || count === 1 ? null : (this.newInstance([]) as CoreCollection<T, CK>);
		}

		// Single item (default behavior)
		if (count === undefined || count === 1) {
			if (arr) {
				return arr.shift() ?? null;
			}
			const firstKey = keys[0];
			const value = items[firstKey as keyof typeof items];
			delete items[firstKey as keyof typeof items];
			return value as T;
		}

		// Multiple items - return Collection
		if (arr) {
			const removed = arr.splice(0, count);
			return this.newInstance(removed) as CoreCollection<T, CK>;
		}

		const result: T[] = [];
		const keysArray = keys;
		const toRemove = Math.min(count, keysArray.length);
		for (let i = 0; i < toRemove; i++) {
			const firstKey = keysArray[i];
			result.push(items[firstKey as keyof typeof items] as T);
			delete items[firstKey as keyof typeof items];
		}
		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};
