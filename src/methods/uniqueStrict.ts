/**
 * uniqueStrict method - strict unique filtering.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { valueRetriever } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

/**
 * The `uniqueStrict` method has the same signature as the `unique` method
 * but uses strict comparison (`===`) to filter unique values.
 *
 * @param keyOrCallback - Property key or callback to determine uniqueness
 * @returns Collection with unique items (strict comparison)
 *
 * @example
 * collect([1, '1', 2, '2', 3])
 *     .uniqueStrict()
 *     .all()
 * // → [1, '1', 2, '2', 3]
 *
 * @example Compare with loose unique:
 * collect([1, '1', 2, '2', 3])
 *     .unique()
 *     .all()
 * // → [1, 2, 3] (loose comparison treats 1 and '1' as equal)
 *
 * @see {@link unique} - Loose equality comparison
 * @see {@link duplicatesStrict} - Find duplicates using strict comparison
 *
 * @category Filtering
 */
export const uniqueStrictMethod: MethodDefinition<'uniqueStrict'> = {
	name: 'uniqueStrict',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback?: ValueRetriever<T, unknown>,
	): CoreCollection<T, CK> {
		const getValue = valueRetriever<T, unknown>(keyOrCallback);
		const seen = new Set<unknown>();
		return filterKeepingKeys(this, (item, k) => {
			const id = getValue(item, k);
			if (seen.has(id)) return false;
			seen.add(id);
			return true;
		});
	},
};
