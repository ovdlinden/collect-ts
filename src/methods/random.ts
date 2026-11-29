/**
 * random/shuffle methods - randomization operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const randomMethod: MethodDefinition<'random'> = {
	name: 'random',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		countOrCallback?: number | ((collection: CoreCollection<T, CK>) => number),
		preserveKeys = false,
	): T | CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? null : Object.keys(this.getItems());

		if (items.length === 0) {
			throw new Error('Cannot get random item from empty collection.');
		}

		// Single random item (no count)
		if (countOrCallback === undefined) {
			const index = Math.floor(Math.random() * items.length);
			return items[index];
		}

		// Resolve count from callback if needed
		const count = typeof countOrCallback === 'function' ? countOrCallback(this) : countOrCallback;

		// Count exceeds length
		if (count > items.length) {
			throw new Error(`You requested ${count} items, but there are only ${items.length} items available.`);
		}

		// Shuffle and take count items
		const indices = items.map((_, i) => i);
		for (let i = indices.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[indices[i], indices[j]] = [indices[j], indices[i]];
		}

		const selectedIndices = indices.slice(0, count);

		if (preserveKeys && keys) {
			const result: Record<string, T> = {};
			for (const idx of selectedIndices) {
				result[keys[idx]] = items[idx];
			}
			return this.newInstance(result, true) as CoreCollection<T, CK>;
		}

		const result: T[] = selectedIndices.map((i) => items[i]);
		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};

export const nthMethod: MethodDefinition<'nth'> = {
	name: 'nth',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, step: number, offset = 0): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		const result: T[] = [];
		for (let i = offset; i < items.length; i += step) {
			result.push(items[i]);
		}

		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};
