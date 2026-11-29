/**
 * reduceInto/reduceSpread/reduceWithKeys methods.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const reduceIntoMethod: MethodDefinition<'reduceInto'> = {
	name: 'reduceInto',
	chainable: false,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		initial: U,
		callback: (carry: U, value: T, key: string) => void,
	): U {
		const arr = this.getArrayItems();
		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				callback(initial, arr[i], String(i));
			}
		} else {
			for (const [key, value] of Object.entries(this.getItems())) {
				callback(initial, value, key);
			}
		}
		return initial;
	},
};

export const reduceSpreadMethod: MethodDefinition<'reduceSpread'> = {
	name: 'reduceSpread',
	chainable: false,
	fn<T, U extends unknown[], CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (...args: [...U, T, string]) => U,
		...initial: U
	): U {
		let result = initial;
		const arr = this.getArrayItems();

		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				result = callback(...result, arr[i], String(i));
			}
		} else {
			for (const [key, value] of Object.entries(this.getItems())) {
				result = callback(...result, value, key);
			}
		}

		return result;
	},
};

export const reduceWithKeysMethod: MethodDefinition<'reduceWithKeys'> = {
	name: 'reduceWithKeys',
	chainable: false,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (carry: U, value: T, key: string) => U,
		initial: U,
	): U {
		let result = initial;
		const arr = this.getArrayItems();

		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				result = callback(result, arr[i], String(i));
			}
		} else {
			for (const [key, value] of Object.entries(this.getItems())) {
				result = callback(result, value, key);
			}
		}

		return result;
	},
};
