/**
 * only method - Category A (standalone + method)
 * Get only the specified keys.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';

/**
 * Standalone only function.
 */
export function only<T, K extends keyof T>(items: T, keys: K[]): Pick<T, K> {
	const result = {} as Pick<T, K>;
	for (const key of keys) {
		if (key in (items as object)) {
			result[key] = items[key];
		}
	}
	return result;
}

export const onlyMethod: MethodDefinition<'only'> = {
	name: 'only',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, keys: string | string[] | null): CoreCollection<T, CK> {
		// null means return all items
		if (keys === null) {
			return this;
		}

		const items = this.getItems();
		const keyArray = Array.isArray(keys) ? keys : [keys];
		const keySet = new Set(keyArray);
		const result: Record<string, T> = {};

		for (const [key, value] of Object.entries(items)) {
			if (keySet.has(key)) {
				result[key] = value;
			}
		}
		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export default onlyMethod;
