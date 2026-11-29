/**
 * add/unshift methods - add items to collection.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { pushMethod } from './put.ts';

export const addMethod: MethodDefinition<'add'> = {
	name: 'add',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, item: T): CoreCollection<T, CK> {
		// Call push's implementation directly, so add works without push attached
		return pushMethod.fn.call(this, item) as CoreCollection<T, CK>;
	},
};

export const unshiftMethod: MethodDefinition<'unshift'> = {
	name: 'unshift',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, ...values: T[]): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			arr.unshift(...values);
			return this;
		}

		const items = this.getItems();
		const newItems: Record<string, T> = {};
		let idx = 0;
		for (const val of values) {
			newItems[String(idx++)] = val;
		}
		for (const [key, val] of Object.entries(items)) {
			newItems[key] = val;
		}
		Object.assign(items, newItems);
		return this;
	},
};
