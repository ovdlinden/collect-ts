/**
 * skip method - Category A (standalone + method)
 * Skip first N items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';
import { lazy } from '../core/method.js';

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
	)(function skip<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, count: number): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		return this.newInstance(items.slice(count)) as CoreCollection<T, CK>;
	}),
};

export default skipMethod;
