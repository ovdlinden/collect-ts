/**
 * combine/union/zip methods - combine collections.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const combineMethod: MethodDefinition<'combine'> = {
	name: 'combine',
	chainable: true,
	fn<T, V, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		values: V[] | CoreCollection<V, CollectionKind>,
	): CoreCollection<V, 'assoc'> {
		const arr = this.getArrayItems();
		const keys = arr ?? Object.values(this.getItems());
		const vals = Array.isArray(values) ? values : values.toArray();

		const result: Record<string, V> = {};
		for (let i = 0; i < keys.length; i++) {
			result[String(keys[i])] = vals[i];
		}

		return this.newInstance(result, true) as unknown as CoreCollection<V, 'assoc'>;
	},
};

export const unionMethod: MethodDefinition<'union'> = {
	name: 'union',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		values: Record<string, T> | CoreCollection<T, CollectionKind>,
	): CoreCollection<T, CK> {
		const items = this.getItems();
		const unionItems =
			'all' in values && typeof (values as CoreCollection<T, CollectionKind>).all === 'function'
				? ((values as CoreCollection<T, CollectionKind>).all() as Record<string, T>)
				: (values as Record<string, T>);

		const result: Record<string, T> = { ...items };
		for (const [key, value] of Object.entries(unionItems)) {
			if (!(key in result)) {
				result[key] = value;
			}
		}

		return this.newInstance(result, true) as CoreCollection<T, CK>;
	},
};

export const zipMethod: MethodDefinition<'zip'> = {
	name: 'zip',
	chainable: true,
	fn<T, V, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		...arrays: (V[] | CoreCollection<V, CollectionKind>)[]
	): CoreCollection<CoreCollection<T | V, 'array'>, 'array'> {
		const items = this.getArrayItems() ?? Object.values(this.getItems());
		const others = arrays.map((values) => (Array.isArray(values) ? values : values.toArray()));

		// Like Laravel, the result is as long as the longest input; gaps are undefined
		const length = Math.max(items.length, ...others.map((values) => values.length));
		const result: CoreCollection<T | V, 'array'>[] = [];
		for (let i = 0; i < length; i++) {
			const tuple: (T | V)[] = [items[i] as T, ...others.map((values) => values[i] as V)];
			result.push(this.newInstance(tuple) as unknown as CoreCollection<T | V, 'array'>);
		}

		return this.newInstance(result) as unknown as CoreCollection<CoreCollection<T | V, 'array'>, 'array'>;
	},
};
