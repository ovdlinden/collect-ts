/**
 * sliding/forPage methods - windowing operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const slidingMethod: MethodDefinition<'sliding'> = {
	name: 'sliding',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		size = 2,
		step = 1,
	): CoreCollection<CoreCollection<T, CK>, 'array'> {
		if (size < 1) {
			throw new Error('Size value must be at least 1.');
		}
		if (step < 1) {
			throw new Error('Step value must be at least 1.');
		}

		// Always use entries to preserve original keys
		// This matches Laravel's behavior where window keys reflect original positions
		const entries = Object.entries(this.getItems());
		const count = entries.length;
		const chunks = Math.floor((count - size) / step) + 1;

		if (chunks < 1) {
			return this.newInstance([]) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
		}

		const result: CoreCollection<T, CK>[] = [];
		for (let i = 0; i < chunks; i++) {
			const start = i * step;
			const chunk = entries.slice(start, start + size);
			// Pass isAssociative from source collection
			result.push(this.newInstance(Object.fromEntries(chunk), this.isAssociative) as CoreCollection<T, CK>);
		}

		return this.newInstance(result) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
	},
};

export const forPageMethod: MethodDefinition<'forPage'> = {
	name: 'forPage',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, page: number, perPage: number): CoreCollection<T, CK> {
		const offset = Math.max(0, (page - 1) * perPage);

		// Associative collections keep their keys, like Laravel
		if (this.isAssociative) {
			const entries = Object.entries(this.getItems()).slice(offset, offset + perPage);
			return this.newInstance(Object.fromEntries(entries), true) as CoreCollection<T, CK>;
		}

		const items = this.getArrayItems() ?? Object.values(this.getItems());
		return this.newInstance(items.slice(offset, offset + perPage)) as CoreCollection<T, CK>;
	},
};
