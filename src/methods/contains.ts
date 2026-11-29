/**
 * contains method - Category A (standalone + method)
 * Check if collection contains a value or matches a predicate.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { operatorForWhere, useAsCallable } from '#core/utils.ts';

/**
 * Standalone contains function.
 */
export function contains<T>(items: readonly T[], value: T | ((item: T, index: number) => boolean)): boolean {
	if (typeof value === 'function') {
		const cb = value as (item: T, index: number) => boolean;
		for (let i = 0; i < items.length; i++) {
			if (cb(items[i], i)) return true;
		}
		return false;
	}

	for (let i = 0; i < items.length; i++) {
		// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
		if (items[i] == value) return true;
	}
	return false;
}

export const containsMethod: MethodDefinition<'contains'> = {
	name: 'contains',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrValue: string | T | ((item: T, key: number | string) => boolean),
		operatorOrValue?: unknown,
		value?: unknown,
	): boolean {
		// biome-ignore lint/complexity/noArguments: detect explicit undefined vs omitted
		const argCount = arguments.length;

		// Check for source-backed collection (generator/iterable) for lazy iteration
		const source = this.getSource?.();
		if (source !== null && source !== undefined) {
			const iter = typeof source === 'function' ? source() : source[Symbol.iterator]();
			let index = 0;

			// Single argument
			if (argCount === 1) {
				// Callback form
				if (useAsCallable(keyOrValue)) {
					const cb = keyOrValue as (item: T, key: number | string) => boolean;
					for (const item of { [Symbol.iterator]: () => iter }) {
						if (cb(item as T, index++)) return true;
					}
					return false;
				}

				// Direct value form
				for (const item of { [Symbol.iterator]: () => iter }) {
					// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
					if (item == keyOrValue) return true;
				}
				return false;
			}

			// Multiple arguments - use operatorForWhere
			const filter = operatorForWhere<T>(keyOrValue as string, operatorOrValue, value);
			for (const item of { [Symbol.iterator]: () => iter }) {
				if (filter(item as T, index++)) return true;
			}
			return false;
		}

		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		// A list passes the index to callbacks, an associative collection its keys
		const keys = arr ? null : Object.keys(this.getItems());

		// Single argument - callback or direct value
		if (argCount === 1) {
			// Callback form
			if (useAsCallable(keyOrValue)) {
				const cb = keyOrValue as (item: T, key: number | string) => boolean;
				for (let i = 0; i < items.length; i++) {
					if (cb(items[i], keys ? keys[i] : i)) return true;
				}
				return false;
			}

			// Direct value form
			for (let i = 0; i < items.length; i++) {
				// biome-ignore lint/suspicious/noDoubleEquals: loose comparison by design
				if (items[i] == keyOrValue) return true;
			}
			return false;
		}

		// Multiple arguments - use operatorForWhere (handles 'key', 'value' and 'key', 'op', 'value')
		const filter = operatorForWhere<T>(keyOrValue as string, operatorOrValue, value);
		for (let i = 0; i < items.length; i++) {
			if (filter(items[i], keys ? keys[i] : i)) return true;
		}
		return false;
	},
};
