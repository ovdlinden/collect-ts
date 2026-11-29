/**
 * concat method - Category A (standalone + method)
 * Concatenate arrays.
 */

import { type CollectionKind, CoreCollection, type MethodDefinition } from '#core';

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
		// Handle array, collection, or any iterable (including Set)
		let otherItems: T[];
		if (Array.isArray(other)) {
			otherItems = other;
		} else if (other instanceof CoreCollection) {
			const all = other.all() as T[] | Record<string, T>;
			otherItems = Array.isArray(all) ? all : Object.values(all);
		} else if (Symbol.iterator in other) {
			otherItems = Array.from(other as Iterable<T>);
		} else {
			otherItems = Object.values(other);
		}

		// Laravel pushes each value, so an associative collection keeps its keys and
		// the new values take the next integer keys.
		if (this.isAssociative) {
			const result: Record<string, T> = { ...this.getItems() };
			const intKeys = Object.keys(result)
				.filter((k) => /^(0|[1-9]\d*)$/.test(k))
				.map(Number);
			let nextKey = intKeys.length > 0 ? Math.max(...intKeys) + 1 : 0;
			for (const item of otherItems) {
				result[String(nextKey++)] = item;
			}
			return this.newInstance(result, true) as CoreCollection<T, CK>;
		}

		const items = this.getArrayItems() ?? Object.values(this.getItems());
		return this.newInstance([...items, ...otherItems]) as CoreCollection<T, CK>;
	},
};
