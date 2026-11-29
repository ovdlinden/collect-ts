/**
 * except method - Category A (standalone + method)
 * Get all except the specified keys.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { isCollection } from '#core/types.ts';
import { filterKeepingKeys } from './where.ts';

/**
 * Standalone except function.
 */
export function except<T, K extends keyof T>(items: T, keys: K[]): Omit<T, K> {
	const result = { ...items } as Omit<T, K>;
	for (const key of keys) {
		delete (result as Record<string, unknown>)[key as string];
	}
	return result;
}

export const exceptMethod: MethodDefinition<'except'> = {
	name: 'except',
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
		return filterKeepingKeys(this, (_value, key) => !keySet.has(String(key)));
	},
};
