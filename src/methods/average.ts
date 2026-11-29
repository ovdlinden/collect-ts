/**
 * average method - alias for avg.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

type ValueRetriever<T> = string | ((value: T, key: string | number) => number);

export const averageMethod: MethodDefinition<'average'> = {
	name: 'average',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, keyOrCallback?: ValueRetriever<T>): number | null {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (items.length === 0) return null;

		let total = 0;
		let count = 0;

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			let value: number;

			if (keyOrCallback === undefined) {
				value = Number(item);
			} else if (typeof keyOrCallback === 'function') {
				value = keyOrCallback(item, arr ? i : Object.keys(this.getItems())[i]);
			} else {
				value = Number(dataGet(item, keyOrCallback));
			}

			if (!Number.isNaN(value)) {
				total += value;
				count++;
			}
		}

		return count > 0 ? total / count : null;
	},
};
