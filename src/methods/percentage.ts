/**
 * percentage method - calculate percentage of matching items.
 */

import type { CollectionKey, CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const percentageMethod: MethodDefinition<'percentage'> = {
	name: 'percentage',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: CollectionKey<CK>) => boolean,
		precision = 2,
	): number | null {
		const total = this.count();
		if (total === 0) return null;

		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		let matchCount = 0;

		for (let i = 0; i < items.length; i++) {
			const key = arr ? i : Object.keys(this.getItems())[i];
			if (callback(items[i], key as CollectionKey<CK>)) {
				matchCount++;
			}
		}

		return Number(((matchCount / total) * 100).toFixed(precision));
	},
};
