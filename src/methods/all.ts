/**
 * all/toArray methods - get underlying items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';

/**
 * The `all` method returns the underlying array or object represented by the collection:
 *
 * @returns The underlying items as an array or object
 *
 * @example
 * collect([1, 2, 3])
 *     .all()
 * // → [1, 2, 3]
 *
 * @example
 * collect({ name: 'Taylor', role: 'Developer' })
 *     .all()
 * // → { name: 'Taylor', role: 'Developer' }
 *
 * @category Finding
 */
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

/**
 * The `toArray` method converts the collection into a plain array or object.
 * - For sequential arrays, returns a plain array
 * - For associative collections, preserves keys as an object
 * - Recursively converts nested Collections
 *
 * @returns Plain array or object of values
 *
 * @example
 * collect([1, 2, 3])
 *     .toArray()
 * // → [1, 2, 3]
 *
 * @example
 * collect({ a: 1, b: 2, c: 3 })
 *     .toArray()
 * // → { a: 1, b: 2, c: 3 }
 *
 * @category Finding
 */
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

export default allMethod;
