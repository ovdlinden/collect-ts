/**
 * take method - Category A (standalone + method)
 * Take first N items (or last N if negative).
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { lazy } from '#core/method.ts';

/**
 * Standalone take function.
 */
export function take<T>(items: readonly T[], count: number): T[] {
	if (count < 0) {
		return items.slice(count);
	}
	return items.slice(0, count);
}

/**
 * Method implementation with lazy dispatch attached.
 */
const takeFn = /* @__PURE__ */ lazy(
	// Lazy transform for LazyCollection
	(n: number) =>
		function* (source: Iterable<unknown>) {
			if (n === 0) return;
			if (n < 0) {
				// Negative: take last N items (must buffer)
				const items = [...source];
				const start = Math.max(0, items.length + n);
				for (let i = start; i < items.length; i++) yield items[i];
				return;
			}
			let count = 0;
			for (const item of source) {
				yield item;
				if (++count >= n) return;
			}
		},
	// Push form for a positive count: stop right after the nth value, as the generator
	// does. take(0) pulls nothing at all and a negative count buffers, so those keep
	// the generator.
	(n: number) =>
		n > 0
			? (downstream) => {
					let count = 0;
					return (item) => downstream(item) && ++count < n;
				}
			: null,
)(function take<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, count: number): CoreCollection<T, CK> {
	// Fast path: array-backed collection - use deferred execution
	if (this.isArrayBacked() && count >= 0) {
		return (this as unknown as { _extend: (op: unknown) => CoreCollection<T, CK> })._extend({
			type: 'take',
			n: count,
			compilable: true,
		});
	}

	// Associative collections keep their keys, like Laravel
	if (this.isAssociative) {
		const entries = Object.entries(this.getItems());
		const kept = count < 0 ? entries.slice(count) : entries.slice(0, count);
		return this.newInstance(Object.fromEntries(kept), true) as CoreCollection<T, CK>;
	}

	// Fallback: immediate execution
	const items = this.getArrayItems() ?? Object.values(this.getItems());
	if (count < 0) {
		return this.newInstance(items.slice(count)) as CoreCollection<T, CK>;
	}
	return this.newInstance(items.slice(0, count)) as CoreCollection<T, CK>;
});

export const takeMethod: MethodDefinition<'take'> = {
	name: 'take',
	chainable: true,
	fn: takeFn,
};
