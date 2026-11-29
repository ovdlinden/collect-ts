/**
 * isEmpty/isNotEmpty methods - check collection emptiness.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const isEmptyMethod: MethodDefinition<'isEmpty'> = {
	name: 'isEmpty',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): boolean {
		return this.count() === 0;
	},
};

export const isNotEmptyMethod: MethodDefinition<'isNotEmpty'> = {
	name: 'isNotEmpty',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): boolean {
		return this.count() > 0;
	},
};
