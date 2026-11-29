/**
 * containsOneItem/containsStrict/doesntContain methods.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';
import { dataGet } from '../core/utils.js';

/**
 * The `containsOneItem` method returns `true` if the collection contains exactly one item.
 *
 * @returns True if collection has exactly one item
 *
 * @example
 * collect([1])
 *     .containsOneItem()
 * // → true
 *
 * @example Multiple items:
 * collect([1, 2])
 *     .containsOneItem()
 * // → false
 *
 * @example Empty:
 * collect([])
 *     .containsOneItem()
 * // → false
 *
 * @see {@link count} - Get number of items
 * @see {@link isEmpty} - Check if empty
 *
 * @category Checking
 */
export const containsOneItemMethod: MethodDefinition<'containsOneItem'> = {
	name: 'containsOneItem',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback?: (item: T, key: number | string) => boolean,
	): boolean {
		// biome-ignore lint/complexity/noArguments: detect explicit undefined vs omitted
		if (arguments.length === 0 || callback === undefined) {
			return this.count() === 1;
		}

		// Count how many items match the callback
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? items.map((_, i) => i) : Object.keys(this.getItems());

		let count = 0;
		for (let i = 0; i < items.length; i++) {
			if (callback(items[i], keys[i])) {
				count++;
				if (count > 1) return false;
			}
		}
		return count === 1;
	},
};

/**
 * The `containsStrict` method determines if the collection contains a given item
 * using strict comparison (`===`).
 *
 * @param key - Key to check, or value if only one argument
 * @param value - Value to check for
 * @returns True if the item exists with strict equality
 *
 * @example
 * collect([1, 2, 3])
 *     .containsStrict(2)
 * // → true
 *
 * @example Strict comparison:
 * collect([1, 2, 3])
 *     .containsStrict('2')
 * // → false (strict: 2 !== '2')
 *
 * @example With key/value:
 * collect([{ id: 1 }, { id: 2 }])
 *     .containsStrict('id', 1)
 * // → true
 *
 * @see {@link contains} - Loose equality
 * @see {@link doesntContain} - Negation
 *
 * @category Checking
 */
export const containsStrictMethod: MethodDefinition<'containsStrict'> = {
	name: 'containsStrict',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrValue: string | T | ((item: T, key: number | string) => boolean),
		value?: unknown,
	): boolean {
		// Check for source-backed collection (generator/iterable) for lazy iteration
		const source = this.getSource?.();
		if (source !== null && source !== undefined) {
			const iter = typeof source === 'function' ? source() : source[Symbol.iterator]();
			let index = 0;

			// Callback form
			if (typeof keyOrValue === 'function') {
				const cb = keyOrValue as (item: T, key: number | string) => boolean;
				for (const item of { [Symbol.iterator]: () => iter }) {
					if (cb(item as T, index++)) return true;
				}
				return false;
			}

			// Key-value form (strict)
			if (value !== undefined) {
				const key = keyOrValue as string;
				for (const item of { [Symbol.iterator]: () => iter }) {
					if (dataGet(item, key) === value) return true;
				}
				return false;
			}

			// Direct value form (strict)
			for (const item of { [Symbol.iterator]: () => iter }) {
				if (item === keyOrValue) return true;
			}
			return false;
		}

		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		// Callback form
		if (typeof keyOrValue === 'function') {
			const cb = keyOrValue as (item: T, key: number | string) => boolean;
			for (let i = 0; i < items.length; i++) {
				if (cb(items[i], arr ? i : Object.keys(this.getItems())[i])) return true;
			}
			return false;
		}

		if (value !== undefined) {
			// Key/value pair check (strict)
			for (const item of items) {
				if (dataGet(item, keyOrValue as string) === value) {
					return true;
				}
			}
			return false;
		}

		// Direct value check (strict)
		for (const item of items) {
			if (item === keyOrValue) {
				return true;
			}
		}

		return false;
	},
};

/**
 * The `doesntContain` method determines if the collection does not contain a given item.
 * This is the inverse of {@link contains}.
 *
 * @param key - Key to check, or value/callback
 * @param value - Value to check for
 * @returns True if the item does NOT exist
 *
 * @example
 * collect([1, 2, 3])
 *     .doesntContain(4)
 * // → true
 *
 * @example Item exists:
 * collect([1, 2, 3])
 *     .doesntContain(2)
 * // → false
 *
 * @example With key/value:
 * collect([{ id: 1 }, { id: 2 }])
 *     .doesntContain('id', 3)
 * // → true
 *
 * @see {@link contains} - Check if item exists
 * @see {@link containsStrict} - Strict equality check
 *
 * @category Checking
 */
export const doesntContainMethod: MethodDefinition<'doesntContain'> = {
	name: 'doesntContain',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | T | ((item: T, key: number | string) => boolean),
		operatorOrValue?: unknown,
		value?: unknown,
	): boolean {
		// Delegate to contains with proper argument handling
		// biome-ignore lint/complexity/noArguments: detect explicit undefined vs omitted
		const argCount = arguments.length;

		// biome-ignore lint/suspicious/noExplicitAny: dynamic method call
		const contains = (this as any).contains.bind(this);

		if (argCount === 3) {
			return !contains(key, operatorOrValue, value);
		}
		if (argCount === 2) {
			return !contains(key, operatorOrValue);
		}
		return !contains(key);
	},
};

export default containsOneItemMethod;
