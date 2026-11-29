/**
 * offset methods - ArrayAccess interface implementation.
 * Provides bracket-style access to collection items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const offsetExistsMethod: MethodDefinition<'offsetExists'> = {
	name: 'offsetExists',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string | number): boolean {
		return String(key) in this.getItems();
	},
};

export const offsetGetMethod: MethodDefinition<'offsetGet'> = {
	name: 'offsetGet',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string | number): T | undefined {
		return this.getItems()[String(key)];
	},
};

export const offsetSetMethod: MethodDefinition<'offsetSet'> = {
	name: 'offsetSet',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string | number | null, value: T): void {
		// For array-backed collections, handle directly
		const arr = this.getArrayItems();
		if (arr !== null) {
			if (key === null) {
				arr.push(value);
			} else {
				arr[Number(key)] = value;
			}
			return;
		}

		// For object-backed collections
		const items = this.getItems();
		if (key === null) {
			// Append: find next numeric key
			const keys = Object.keys(items)
				.map(Number)
				.filter((n) => !Number.isNaN(n));
			const nextKey = keys.length > 0 ? Math.max(...keys) + 1 : 0;
			items[String(nextKey)] = value;
		} else {
			items[String(key)] = value;
		}
	},
};

export const offsetUnsetMethod: MethodDefinition<'offsetUnset'> = {
	name: 'offsetUnset',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key: string | number): void {
		const items = this.getItems();
		delete items[String(key)];
		// Same bookkeeping as forget(): drop the cached array view
		this.invalidateArrayItems?.();
		this.invalidateNextNumericKey?.();
	},
};
