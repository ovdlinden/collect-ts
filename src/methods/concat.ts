/**
 * concat method - Category A (standalone + method)
 * Concatenate arrays.
 */

import { type CollectionKind, CoreCollection, type MethodDefinition } from '../core/index.js';

/**
 * Standalone concat function.
 */
export function concat<T>(items: readonly T[], ...others: readonly (readonly T[])[]): T[] {
	const result = [...items];
	for (const arr of others) {
		for (let i = 0; i < arr.length; i++) {
			result.push(arr[i]);
		}
	}
	return result;
}

export const concatMethod: MethodDefinition<'concat'> = {
	name: 'concat',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		other: T[] | CoreCollection<T, CollectionKind> | Iterable<T>,
	): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		// Handle array, collection, or any iterable (including Set)
		let otherItems: T[];
		if (Array.isArray(other)) {
			otherItems = other;
		} else if (other instanceof CoreCollection) {
			otherItems = other.toArray() as T[];
		} else if (Symbol.iterator in other) {
			otherItems = Array.from(other as Iterable<T>);
		} else {
			otherItems = Object.values(other);
		}

		return this.newInstance([...items, ...otherItems]) as CoreCollection<T, CK>;
	},
};

export default concatMethod;
