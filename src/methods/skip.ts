/**
 * skip method - Category A (standalone + method)
 * Skip first N items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { lazy } from '#core/method.ts';

/**
 * Standalone skip function.
 */
export function skip<T>(items: readonly T[], count: number): T[] {
	return items.slice(count);
}

export const skipMethod: MethodDefinition<'skip'> = {
	name: 'skip',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy(
		(count: number) =>
			function* (source: Iterable<unknown>) {
				let index = 0;
				for (const item of source) if (index++ >= count) yield item;
			},
		// The same step in push form
		(count: number) => (downstream) => {
			let index = 0;
			return (item) => (index++ >= count ? downstream(item) : true);
		},
	)(function skip<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, count: number): CoreCollection<T, CK> {
		// Associative collections keep their keys, like Laravel
		if (this.isAssociative) {
			const entries = Object.entries(this.getItems()).slice(count);
			return this.newInstance(Object.fromEntries(entries), true) as CoreCollection<T, CK>;
		}
		// Array-backed list: defer, so a following take/where/first can share one loop
		if (this.isArrayBacked() && count >= 0) {
			return (this as unknown as { _extend: (op: unknown) => CoreCollection<T, CK> })._extend({
				type: 'skip',
				n: count,
				compilable: true,
			});
		}
		const items = this.getArrayItems() ?? Object.values(this.getItems());
		return this.newInstance(items.slice(count)) as CoreCollection<T, CK>;
	}),
};
