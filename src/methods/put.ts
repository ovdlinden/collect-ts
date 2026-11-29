/**
 * put/push/prepend methods - add items to this.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

/**
 * The `put` method sets the given key and value in the this.
 * This method modifies the collection in place.
 *
 * @param key - Key to set
 * @param value - Value to set
 * @returns The collection (for chaining)
 *
 * @example
 * collect({ name: 'Taylor' })
 *     .put('age', 25)
 *     .all()
 * // → { name: 'Taylor', age: 25 }
 *
 * @example Update existing key:
 * collect({ name: 'Taylor', age: 25 })
 *     .put('age', 26)
 *     .all()
 * // → { name: 'Taylor', age: 26 }
 *
 * @see {@link push} - Append to end of array
 * @see {@link prepend} - Add to beginning
 * @see {@link get} - Retrieve value by key
 *
 * @category Transforming
 */
export const putMethod: MethodDefinition<'put'> = {
	name: 'put',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string | number | null,
		value: T,
	): CoreCollection<T, CK> {
		putItem.call(this, key, value);
		return this;
	},
};

/**
 * Set `key` to `value` the way PHP's `$items[$key] = $value` does. A null key
 * appends. On a list, an index that overwrites an item or appends right after
 * the last one keeps it a list; any other key turns it associative.
 */
export function putItem<T, CK extends CollectionKind>(
	this: CoreCollection<T, CK>,
	key: string | number | null,
	value: T,
): void {
	if (key === null) {
		pushItems.call(this, [value]);
		return;
	}

	if (!this.isAssociative) {
		const arr = arrayOf.call(this);
		const index = listIndex(key);
		if (arr !== null) {
			if (index !== null && index <= arr.length) {
				arr[index] = value;
				arrayChanged.call(this);
				return;
			}
		} else if (index !== null) {
			this.getItems()[String(index)] = value;
			this.invalidateNextNumericKey();
			return;
		}
		makeAssociative.call(this)[String(key)] = value;
		return;
	}

	this.getItems()[String(key)] = value;
	this.invalidateNextNumericKey();
}

/** Append values under the next integer key, like PHP's `$items[] = $value`. */
function pushItems<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, values: T[]): void {
	const arr = arrayOf.call(this);
	if (arr !== null) {
		arr.push(...values);
		arrayChanged.call(this);
		return;
	}
	const items = this.getItems();
	const keys = Object.keys(items)
		.map(listIndex)
		.filter((n) => n !== null);
	let nextKey = keys.length > 0 ? Math.max(...keys) + 1 : 0;
	for (const value of values) {
		items[String(nextKey++)] = value;
	}
	this.invalidateNextNumericKey();
}

/** The backing array of a list collection, consuming a generator source first. */
function arrayOf<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): T[] | null {
	return this.getArrayItems() ?? (this.isAssociative ? null : this.ensureConsumed());
}

/** After an in-place array change, rebuild the keyed view from the array on next read. */
function arrayChanged<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): void {
	this._lazyItems = true;
	this.invalidateNextNumericKey();
}

/** Turn a list into an associative collection in place and return its keyed items. */
function makeAssociative<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): Record<string, T> {
	const items = this.getItems();
	this.invalidateArrayItems();
	this._isAssociative = true;
	this.invalidateNextNumericKey();
	return items;
}

/** A key that addresses a list position (a non-negative integer or its canonical string), or null. */
function listIndex(key: string | number): number | null {
	const index = typeof key === 'number' ? key : /^(0|[1-9]\d*)$/.test(key) ? Number(key) : Number.NaN;
	return Number.isSafeInteger(index) && index >= 0 ? index : null;
}

/**
 * The `push` method appends an item to the end of the this.
 * This method modifies the collection in place.
 *
 * @param values - Values to append
 * @returns The collection (for chaining)
 *
 * @example
 * collect([1, 2, 3])
 *     .push(4)
 *     .all()
 * // → [1, 2, 3, 4]
 *
 * @example Multiple values:
 * collect([1, 2])
 *     .push(3, 4, 5)
 *     .all()
 * // → [1, 2, 3, 4, 5]
 *
 * @see {@link prepend} - Add to beginning
 * @see {@link put} - Set by key
 * @see {@link pop} - Remove from end
 *
 * @category Transforming
 */
export const pushMethod: MethodDefinition<'push'> = {
	name: 'push',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, ...values: T[]): CoreCollection<T, CK> {
		pushItems.call(this, values);
		return this;
	},
};

/**
 * The `prepend` method adds an item to the beginning of the this.
 * This method modifies the collection in place.
 *
 * @param value - Value to prepend
 * @param key - Optional key for the value (for associative collections)
 * @returns The collection (for chaining)
 *
 * @example
 * collect([2, 3, 4])
 *     .prepend(1)
 *     .all()
 * // → [1, 2, 3, 4]
 *
 * @example With key:
 * collect({ b: 2, c: 3 })
 *     .prepend(1, 'a')
 *     .all()
 * // → { a: 1, b: 2, c: 3 }
 *
 * @see {@link push} - Add to end
 * @see {@link shift} - Remove from beginning
 *
 * @category Transforming
 */
export const prependMethod: MethodDefinition<'prepend'> = {
	name: 'prepend',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T,
		key?: string | number,
	): CoreCollection<T, CK> {
		if (key === undefined && !this.isAssociative) {
			const arr = arrayOf.call(this);
			if (arr !== null) {
				arr.unshift(value);
				arrayChanged.call(this);
				return this;
			}
		}

		// With a key this is PHP's `[$key => $value] + $items`; without one it is
		// `array_unshift`, which renumbers integer keys and keeps string keys.
		const items = key === undefined || this.isAssociative ? this.getItems() : (makeAssociative<T, CK>).call(this);
		const newItems: Record<string, T> = {};
		let nextIndex = 0;
		if (key === undefined) {
			newItems[String(nextIndex++)] = value;
		} else {
			newItems[String(key)] = value;
		}
		for (const [k, v] of Object.entries(items)) {
			if (key === undefined && listIndex(k) !== null) {
				newItems[String(nextIndex++)] = v;
			} else if (!Object.hasOwn(newItems, k)) {
				newItems[k] = v;
			}
		}

		for (const k of Object.keys(items)) delete items[k];
		Object.assign(items, newItems);
		this.invalidateNextNumericKey();
		return this;
	},
};
