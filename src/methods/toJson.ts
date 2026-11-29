/**
 * toJson/toString methods - serialization.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const toJsonMethod: MethodDefinition<'toJson'> = {
	name: 'toJson',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): string {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return JSON.stringify(arr);
		}
		return JSON.stringify(this.getItems());
	},
};

export const toPrettyJsonMethod: MethodDefinition<'toPrettyJson'> = {
	name: 'toPrettyJson',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, indent = 2): string {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return JSON.stringify(arr, null, indent);
		}
		return JSON.stringify(this.getItems(), null, indent);
	},
};

export const toStringMethod: MethodDefinition<'toString'> = {
	name: 'toString',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): string {
		const arr = this.getArrayItems();
		if (arr !== null) {
			return arr.join(', ');
		}
		return JSON.stringify(this.getItems());
	},
};
