/**
 * dump/dd methods - debugging utilities.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const dumpMethod: MethodDefinition<'dump'> = {
	name: 'dump',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, label?: string): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (label) {
			console.log(items, label);
		} else {
			console.log(items);
		}

		return this;
	},
};

export const ddMethod: MethodDefinition<'dd'> = {
	name: 'dd',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, label?: string): never {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (label) {
			console.log(items, label);
		} else {
			console.log(items);
		}

		throw new Error('dd() called - execution halted');
	},
};
