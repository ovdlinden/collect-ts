/**
 * slice method - Category A (standalone + method)
 * Extract a slice of items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

/**
 * Standalone slice function.
 */
export function slice<T>(items: readonly T[], start: number, length?: number): T[] {
	if (length === undefined) {
		return items.slice(start);
	}
	return items.slice(start, start + length);
}

export const sliceMethod: MethodDefinition<'slice'> = {
	name: 'slice',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, start: number, length?: number): CoreCollection<T, CK> {
		// Associative collections keep their keys, like Laravel
		if (this.isAssociative) {
			const entries = Object.entries(this.getItems());
			const kept = length === undefined ? entries.slice(start) : entries.slice(start, start + length);
			return this.newInstance(Object.fromEntries(kept), true) as CoreCollection<T, CK>;
		}

		const items = this.getArrayItems() ?? Object.values(this.getItems());
		const result = length === undefined ? items.slice(start) : items.slice(start, start + length);
		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};
