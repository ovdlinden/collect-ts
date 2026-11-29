/**
 * get method - retrieve item by key with optional default.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

export const getMethod: MethodDefinition<'get'> = {
	name: 'get',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | number | null,
		defaultValue?: T | (() => T),
	): T | undefined {
		const items = this.getItems();
		// Handle null key as empty string
		const keyStr = key === null ? '' : String(key);
		const value = dataGet(items, keyStr);

		if (value !== undefined) {
			return value as T;
		}

		if (defaultValue !== undefined) {
			return typeof defaultValue === 'function' ? (defaultValue as () => T)() : defaultValue;
		}

		return undefined;
	},
};
