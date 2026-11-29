/**
 * chunk method - Category A (standalone + method)
 * Split into chunks of given size.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';
import { lazy } from '../core/method.js';

/**
 * Standalone chunk function.
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
	if (size <= 0) return [];
	const result: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		result.push(items.slice(i, i + size));
	}
	return result;
}

export const chunkMethod: MethodDefinition<'chunk'> = {
	name: 'chunk',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy(
		(size: number) =>
			function* (source: Iterable<unknown>) {
				if (size <= 0) return;
				let chunk: unknown[] = [];
				for (const item of source) {
					chunk.push(item);
					if (chunk.length === size) {
						yield chunk;
						chunk = [];
					}
				}
				if (chunk.length > 0) yield chunk;
			},
	)(function chunk<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		size: number,
		preserveKeys = false,
	): CoreCollection<CoreCollection<T, CK>, CK> {
		if (size <= 0) return this.newInstance([]) as CoreCollection<CoreCollection<T, CK>, CK>;

		const arr = this.getArrayItems();

		// Fast path for arrays (never preserve keys for arrays - match Laravel)
		if (arr) {
			const result: CoreCollection<T, CK>[] = [];
			for (let i = 0; i < arr.length; i += size) {
				result.push(this.newInstance(arr.slice(i, i + size)) as CoreCollection<T, CK>);
			}
			return this.newInstance(result) as CoreCollection<CoreCollection<T, CK>, CK>;
		}

		// Object/associative collections
		const entries = Object.entries(this.getItems());
		const result: CoreCollection<T, CK>[] = [];

		for (let i = 0; i < entries.length; i += size) {
			const chunkEntries = entries.slice(i, i + size);
			if (preserveKeys) {
				// Preserve original keys for associative collections
				result.push(this.newInstance(Object.fromEntries(chunkEntries), true) as CoreCollection<T, CK>);
			} else {
				// Don't preserve keys - create array collection
				result.push(
					this.newInstance(
						chunkEntries.map(([, v]) => v),
						false,
					) as CoreCollection<T, CK>,
				);
			}
		}
		return this.newInstance(result) as CoreCollection<CoreCollection<T, CK>, CK>;
	}),
};

export default chunkMethod;
