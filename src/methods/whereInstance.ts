/**
 * whereInstanceOf/whereInStrict/whereNotInStrict methods.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { filterKeepingKeys } from './where.ts';
import { filterWhereIn } from './whereIn.ts';

export const whereInstanceOfMethod: MethodDefinition<'whereInstanceOf'> = {
	name: 'whereInstanceOf',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		type: new (...args: unknown[]) => U,
	): CoreCollection<U, CK> {
		return filterKeepingKeys(this, (item) => item instanceof type) as unknown as CoreCollection<U, CK>;
	},
};

export const whereInStrictMethod: MethodDefinition<'whereInStrict'> = {
	name: 'whereInStrict',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string, values: unknown[]): CoreCollection<T, CK> {
		return filterWhereIn(this, key, values, true, true);
	},
};

export const whereNotInStrictMethod: MethodDefinition<'whereNotInStrict'> = {
	name: 'whereNotInStrict',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string, values: unknown[]): CoreCollection<T, CK> {
		return filterWhereIn(this, key, values, true, false);
	},
};
