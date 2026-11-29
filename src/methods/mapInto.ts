/**
 * mapInto/mapSpread/mapWithKeys/mapToDictionary/mapToGroups methods.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const mapIntoMethod: MethodDefinition<'mapInto'> = {
	name: 'mapInto',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		classConstructor: new (value: T, key: number | string) => U,
	): CoreCollection<U, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			const result: U[] = [];
			for (let i = 0; i < arr.length; i++) {
				result.push(new classConstructor(arr[i], i));
			}
			return this.newInstance(result) as unknown as CoreCollection<U, CK>;
		}

		const items = this.getItems();
		const result: Record<string, U> = {};
		for (const [key, value] of Object.entries(items)) {
			result[key] = new classConstructor(value, key);
		}
		return this.newInstance(result, true) as unknown as CoreCollection<U, CK>;
	},
};

export const mapSpreadMethod: MethodDefinition<'mapSpread'> = {
	name: 'mapSpread',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (...args: unknown[]) => U,
	): CoreCollection<U, CK> {
		const arr = this.getArrayItems();
		if (arr !== null) {
			const result: U[] = [];
			for (let i = 0; i < arr.length; i++) {
				const item = arr[i];
				if (Array.isArray(item)) {
					result.push(callback(...item, i));
				} else {
					result.push(callback(item, i));
				}
			}
			return this.newInstance(result) as unknown as CoreCollection<U, CK>;
		}

		const items = this.getItems();
		const result: Record<string, U> = {};
		for (const [key, value] of Object.entries(items)) {
			if (Array.isArray(value)) {
				result[key] = callback(...value, key);
			} else {
				result[key] = callback(value, key);
			}
		}
		return this.newInstance(result, true) as unknown as CoreCollection<U, CK>;
	},
};

export const mapWithKeysMethod: MethodDefinition<'mapWithKeys'> = {
	name: 'mapWithKeys',
	chainable: true,
	fn<T, K extends string | number, V, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: number | string) => [K, V],
	): CoreCollection<V, 'assoc'> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? items.map((_, i) => i) : Object.keys(this.getItems());

		const result: Record<string, V> = {};
		for (let i = 0; i < items.length; i++) {
			const [newKey, newValue] = callback(items[i] as T, keys[i]);
			result[String(newKey)] = newValue;
		}

		return this.newInstance(result, true) as unknown as CoreCollection<V, 'assoc'>;
	},
};
