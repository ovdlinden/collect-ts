/**
 * whereNull/whereNotNull methods - filter by null/undefined values.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

export const whereNullMethod: MethodDefinition<'whereNull'> = {
	name: 'whereNull',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key?: string): CoreCollection<T, CK> {
		return filterKeepingKeys(this, (item) => {
			const value = key ? dataGet(item, key) : item;
			return value === null || value === undefined;
		});
	},
};

export const whereNotNullMethod: MethodDefinition<'whereNotNull'> = {
	name: 'whereNotNull',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key?: string): CoreCollection<T, CK> {
		return filterKeepingKeys(this, (item) => {
			const value = key ? dataGet(item, key) : item;
			return value !== null && value !== undefined;
		});
	},
};
