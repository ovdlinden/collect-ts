/**
 * median/mode methods - statistical operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet } from '#core/utils.ts';

export const medianMethod: MethodDefinition<'median'> = {
	name: 'median',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key?: string): number | null {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (items.length === 0) return null;

		const values: number[] = [];
		for (const item of items) {
			const value = key ? Number(dataGet(item, key)) : Number(item);
			if (!Number.isNaN(value)) {
				values.push(value);
			}
		}

		if (values.length === 0) return null;

		values.sort((a, b) => a - b);
		const mid = Math.floor(values.length / 2);

		if (values.length % 2 === 0) {
			return (values[mid - 1] + values[mid]) / 2;
		}

		return values[mid];
	},
};

export const modeMethod: MethodDefinition<'mode'> = {
	name: 'mode',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, key?: string): unknown[] | null {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (items.length === 0) return null;

		const counts = new Map<unknown, number>();
		let maxCount = 0;

		for (const item of items) {
			const value = key ? dataGet(item, key) : item;
			const count = (counts.get(value) || 0) + 1;
			counts.set(value, count);
			if (count > maxCount) maxCount = count;
		}

		const modes: unknown[] = [];
		for (const [value, count] of counts) {
			if (count === maxCount) {
				modes.push(value);
			}
		}

		return modes;
	},
};
