/**
 * transform method - mutating map operation.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const transformMethod: MethodDefinition<'transform'> = {
	name: 'transform',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: number | string) => T,
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				arr[i] = callback(arr[i], i);
			}
		} else {
			const items = this.getItems();
			for (const key of Object.keys(items)) {
				items[key] = callback(items[key], key);
			}
		}

		return this;
	},
};
