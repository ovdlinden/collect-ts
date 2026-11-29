/**
 * only method - Category A (standalone + method)
 * Get only the specified keys.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { isCollection } from '#core/types.ts';
import { filterKeepingKeys } from './where.ts';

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
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keys: string | number | (string | number)[] | CoreCollection<string | number, CollectionKind> | null,
	): CoreCollection<T, CK> {
		// null means every item
		if (keys === null) {
			return filterKeepingKeys(this, () => true);
		}

		const keyArray = Array.isArray(keys) ? keys : isCollection(keys) ? Object.values(keys.all()) : [keys];
		const keySet = new Set(keyArray.map(String));
		return filterKeepingKeys(this, (_value, key) => keySet.has(String(key)));
	},
};
