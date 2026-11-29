/**
 * has/hasAny/hasMany methods - check for key existence.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

export const hasMethod: MethodDefinition<'has'> = {
	name: 'has',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, keys: string | number | (string | number)[]): boolean {
		const items = this.getItems();
		const keyArray = Array.isArray(keys) ? keys : [keys];

		for (const key of keyArray) {
			if (dataGet(items, String(key)) === undefined) {
				return false;
			}
		}

		return true;
	},
};

export const hasAnyMethod: MethodDefinition<'hasAny'> = {
	name: 'hasAny',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, keys: (string | number)[]): boolean {
		const items = this.getItems();

		for (const key of keys) {
			if (dataGet(items, String(key)) !== undefined) {
				return true;
			}
		}

		return false;
	},
};
