/**
 * keyBy method - Category A (standalone + method)
 * Key the collection by the given key.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { toGroupKey, valueRetriever } from '#core/utils.ts';

/**
 * Standalone keyBy function.
 */
export function keyBy<T>(items: readonly T[], key: keyof T | ((item: T, index: number) => string)): Record<string, T> {
	const getValue =
		typeof key === 'function' ? key : (item: T) => String((item as Record<string, unknown>)[key as string]);
	const result: Record<string, T> = Object.create(null);
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		result[getValue(item, i)] = item;
	}
	return result;
}

export const keyByMethod: MethodDefinition<'keyBy'> = {
	name: 'keyBy',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: ValueRetriever<T, string>,
	): CoreCollection<T, 'assoc'> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const getValue = valueRetriever<T, string>(key);

		const result: Record<string, T> = Object.create(null);
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const k = getValue(item, i) as unknown;
			// A number is its own property key (String(n) is what toGroupKey gives); using it
			// directly skips the string round trip for integer ids
			result[typeof k === 'number' ? (k as unknown as string) : toGroupKey(k)] = item;
		}
		return this.newInstance(result, true) as CoreCollection<T, 'assoc'>;
	},
};
