/**
 * whereNotBetween method - filter items outside a range.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';
import { filterKeepingKeys } from './where.ts';

export const whereNotBetweenMethod: MethodDefinition<'whereNotBetween'> = {
	name: 'whereNotBetween',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string,
		values: [number, number],
	): CoreCollection<T, CK> {
		const [min, max] = values;
		return filterKeepingKeys(this, (item) => {
			const value = dataGet(item, key) as number;
			return value < min || value > max;
		});
	},
};
