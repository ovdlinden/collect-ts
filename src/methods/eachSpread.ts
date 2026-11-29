/**
 * eachSpread method - iterate with spread arguments.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const eachSpreadMethod: MethodDefinition<'eachSpread'> = {
	name: 'eachSpread',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (...args: unknown[]) => boolean | undefined,
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				const item = arr[i];
				const result = Array.isArray(item) ? callback(...item, i) : callback(item, i);
				if (result === false) break;
			}
		} else {
			const items = this.getItems();
			for (const [key, value] of Object.entries(items)) {
				const result = Array.isArray(value) ? callback(...value, key) : callback(value, key);
				if (result === false) break;
			}
		}

		return this;
	},
};
