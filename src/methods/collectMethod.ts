/**
 * collect/toBase methods - create collection copies.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const collectMethod: MethodDefinition<'collect'> = {
	name: 'collect',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return this.newInstance([...arr]) as CoreCollection<T, CK>;
		}
		return this.newInstance({ ...this.getItems() }, true) as CoreCollection<T, CK>;
	},
};

export const toBaseMethod: MethodDefinition<'toBase'> = {
	name: 'toBase',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return this.newInstance([...arr]) as CoreCollection<T, CK>;
		}
		return this.newInstance({ ...this.getItems() }, true) as CoreCollection<T, CK>;
	},
};
