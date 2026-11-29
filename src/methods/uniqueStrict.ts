/**
 * uniqueStrict method - strict unique filtering.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ValueRetriever } from '#core';
import { valueRetriever } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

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
