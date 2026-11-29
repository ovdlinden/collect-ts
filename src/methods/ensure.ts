/**
 * ensure method - type checking.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { UnexpectedValueException } from '#exceptions';

export const ensureMethod: MethodDefinition<'ensure'> = {
	name: 'ensure',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		// biome-ignore lint/complexity/noBannedTypes: Laravel API compatibility requires Function type
		types: string | Function | (string | Function)[],
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const typeArray = Array.isArray(types) ? types : [types];

		for (const item of items) {
			let matches = false;

			for (const type of typeArray) {
				if (typeof type === 'string') {
					if (type === 'null' && item === null) {
						matches = true;
						break;
					}
					if (type === 'array' && Array.isArray(item)) {
						matches = true;
						break;
					}
					if (typeof item === type) {
						matches = true;
						break;
					}
				} else if (typeof type === 'function') {
					if (item instanceof type) {
						matches = true;
						break;
					}
				}
			}

			if (!matches) {
				const expected = typeArray.map((t) => (typeof t === 'string' ? t : t.name)).join(' or ');
				const actual = typeof item;
				throw new UnexpectedValueException(`Collection item is of type ${actual}, expected ${expected}.`);
			}
		}

		return this;
	},
};
