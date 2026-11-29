/**
 * pull/forget methods - remove items by key.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const pullMethod: MethodDefinition<'pull'> = {
	name: 'pull',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | number,
		defaultValue?: T | (() => T),
	): T | undefined {
		const items = this.getItems();
		const strKey = String(key);

		if (strKey in items) {
			const value = items[strKey];
			delete items[strKey];
			// Invalidate cached array items after mutation
			this.invalidateArrayItems?.();
			// Reset next numeric key cache
			this.invalidateNextNumericKey?.();
			return value;
		}

		// Support callable default
		if (typeof defaultValue === 'function') {
			return (defaultValue as () => T)();
		}
		return defaultValue;
	},
};

export const forgetMethod: MethodDefinition<'forget'> = {
	name: 'forget',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keys: string | number | (string | number)[],
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const keyArray = Array.isArray(keys) ? keys : [keys];

		for (const key of keyArray) {
			delete items[String(key)];
		}

		// Invalidate cached array items after mutation
		this.invalidateArrayItems?.();
		// Reset next numeric key cache
		this.invalidateNextNumericKey?.();

		return this;
	},
};
