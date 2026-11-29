/**
 * duplicatesStrict method - find duplicates using strict equality.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

type ValueRetriever<T> = string | ((value: T, key: string | number) => unknown);

export const duplicatesStrictMethod: MethodDefinition<'duplicatesStrict'> = {
	name: 'duplicatesStrict',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, callback?: ValueRetriever<T>): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? items.map((_, i) => String(i)) : Object.keys(this.getItems());

		const seen = new Set<unknown>();
		const duplicates: Record<string, T> = {};

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			let value: unknown;

			if (callback === undefined) {
				value = item;
			} else if (typeof callback === 'function') {
				value = callback(item, keys[i]);
			} else {
				value = dataGet(item, callback);
			}

			if (seen.has(value)) {
				duplicates[keys[i]] = item;
			} else {
				seen.add(value);
			}
		}

		return this.newInstance(duplicates, true) as CoreCollection<T, CK>;
	},
};
