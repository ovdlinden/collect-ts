/**
 * split/splitIn methods - divide into groups.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { chunkCollection } from './chunk.ts';

export const splitMethod: MethodDefinition<'split'> = {
	name: 'split',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		numberOfGroups: number,
	): CoreCollection<CoreCollection<T, CK>, 'array'> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (numberOfGroups < 1 || items.length === 0) {
			return this.newInstance([]) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
		}

		const groupSize = Math.floor(items.length / numberOfGroups);
		const remainder = items.length % numberOfGroups;
		const result: CoreCollection<T, CK>[] = [];
		let offset = 0;

		for (let i = 0; i < numberOfGroups; i++) {
			const size = groupSize + (i < remainder ? 1 : 0);
			if (size > 0) {
				result.push(this.newInstance(items.slice(offset, offset + size)) as CoreCollection<T, CK>);
				offset += size;
			}
		}

		return this.newInstance(result) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
	},
};

export const splitInMethod: MethodDefinition<'splitIn'> = {
	name: 'splitIn',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		numberOfGroups: number,
	): CoreCollection<CoreCollection<T, CK>, 'array'> {
		if (numberOfGroups < 1) {
			return this.newInstance([]) as unknown as CoreCollection<CoreCollection<T, CK>, 'array'>;
		}

		// Full groups first, like chunk(): associative input keeps its keys
		return chunkCollection(this, Math.ceil(this.count() / numberOfGroups));
	},
};
