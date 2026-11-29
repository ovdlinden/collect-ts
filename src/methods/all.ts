/**
 * all/toArray methods - get underlying items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const allMethod: MethodDefinition<'all'> = {
	name: 'all',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): T[] | Record<string, T> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return arr;
		}
		const items = this.getItems();
		// If not associative, return values as array (even if stored as object)
		return this.isAssociative ? items : Object.values(items);
	},
};

export const toArrayMethod: MethodDefinition<'toArray'> = {
	name: 'toArray',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): T[] | Record<string, T> {
		const arr = this.getArrayItems();

		if (arr !== null) {
			const result: unknown[] = [];
			for (const val of arr) {
				// Recursively convert nested collections
				if (val !== null && typeof val === 'object' && 'toArray' in val && typeof val.toArray === 'function') {
					result.push((val as { toArray: () => unknown }).toArray());
				} else {
					result.push(val);
				}
			}
			return result as T[];
		}

		const items = this.getItems();
		const keys = Object.keys(items);

		if (keys.length === 0) {
			return [];
		}

		// Check if keys are sequential (0, 1, 2, ...)
		const isSequentialArray = keys.every((k, i) => k === String(i));

		if (isSequentialArray) {
			const result: unknown[] = [];
			for (const key of keys) {
				const val = items[key];
				if (val !== null && typeof val === 'object' && 'toArray' in val && typeof val.toArray === 'function') {
					result.push((val as { toArray: () => unknown }).toArray());
				} else {
					result.push(val);
				}
			}
			return result as T[];
		}

		// Non-sequential keys - return as object
		const result: Record<string, unknown> = {};
		for (const key of keys) {
			const val = items[key];
			if (val !== null && typeof val === 'object' && 'toArray' in val && typeof val.toArray === 'function') {
				result[key] = (val as { toArray: () => unknown }).toArray();
			} else {
				result[key] = val;
			}
		}
		return result as Record<string, T>;
	},
};
