/**
 * firstWhere/firstOrFail/sole methods - find first matching items.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { dataGet, operatorForWhere } from '#core/utils.ts';
import { ItemNotFoundException, MultipleItemsFoundException } from '#exceptions';

export const firstWhereMethod: MethodDefinition<'firstWhere'> = {
	name: 'firstWhere',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		key: string,
		operatorOrValue?: string | unknown,
		value?: unknown,
	): T | undefined {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		let operator: string;
		let compareValue: unknown;

		if (value !== undefined) {
			operator = operatorOrValue as string;
			compareValue = value;
		} else if (operatorOrValue !== undefined) {
			operator = '=';
			compareValue = operatorOrValue;
		} else {
			// Just check for truthy value at key
			for (const item of items) {
				if (dataGet(item, key)) {
					return item as T;
				}
			}
			return undefined;
		}

		// Hot path: a plain property name with loose equality, the usual firstWhere(key, value)
		const plain = typeof key === 'string' && !key.includes('.');
		if (plain && (operator === '=' || operator === '==')) {
			for (let i = 0; i < items.length; i++) {
				const item = items[i];
				const itemValue =
					typeof item === 'object' && item !== null ? (item as Record<string, unknown>)[key] : undefined;
				// biome-ignore lint/suspicious/noDoubleEquals: Laravel loose comparison
				if (itemValue == compareValue) return item as T;
			}
			return undefined;
		}

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const itemValue = plain
				? typeof item === 'object' && item !== null
					? (item as Record<string, unknown>)[key]
					: undefined
				: dataGet(item, key);
			let matches = false;

			switch (operator) {
				case '=':
				case '==':
					// biome-ignore lint/suspicious/noDoubleEquals: Laravel loose comparison
					matches = itemValue == compareValue;
					break;
				case '===':
					matches = itemValue === compareValue;
					break;
				case '!=':
				case '<>':
					// biome-ignore lint/suspicious/noDoubleEquals: Laravel loose comparison
					matches = itemValue != compareValue;
					break;
				case '<':
					matches = (itemValue as number) < (compareValue as number);
					break;
				case '<=':
					matches = (itemValue as number) <= (compareValue as number);
					break;
				case '>':
					matches = (itemValue as number) > (compareValue as number);
					break;
				case '>=':
					matches = (itemValue as number) >= (compareValue as number);
					break;
			}

			if (matches) {
				return item as T;
			}
		}

		return undefined;
	},
};

export const firstOrFailMethod: MethodDefinition<'firstOrFail'> = {
	name: 'firstOrFail',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback?: string | ((item: T, key: number | string) => boolean),
		operatorOrValue?: unknown,
		value?: unknown,
	): T {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? items.map((_, i) => i) : Object.keys(this.getItems());

		// biome-ignore lint/complexity/noArguments: detect explicit undefined vs omitted
		const argCount = arguments.length;

		// With arguments - determine the callback
		if (argCount > 0 && keyOrCallback !== undefined) {
			let callback: (item: T, key: number | string) => boolean;

			if (typeof keyOrCallback === 'function') {
				callback = keyOrCallback as (item: T, key: number | string) => boolean;
			} else {
				// String key - use operatorForWhere
				if (argCount === 1) {
					// Truthy check: firstOrFail('active')
					callback = operatorForWhere<T>(keyOrCallback, '=', true);
				} else {
					// Key-operator-value or key-value
					callback = operatorForWhere<T>(keyOrCallback, operatorOrValue, value);
				}
			}

			for (let i = 0; i < items.length; i++) {
				if (callback(items[i] as T, keys[i])) {
					return items[i] as T;
				}
			}
			throw new ItemNotFoundException('No item found matching the given criteria.');
		}

		if (items.length === 0) {
			throw new ItemNotFoundException('Collection is empty.');
		}

		return items[0] as T;
	},
};

export const soleMethod: MethodDefinition<'sole'> = {
	name: 'sole',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback?: string | ((item: T, key: number | string) => boolean),
		value?: unknown,
	): T {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());
		const keys = arr ? items.map((_, i) => i) : Object.keys(this.getItems());

		const matches: T[] = [];

		for (let i = 0; i < items.length; i++) {
			let isMatch = false;

			if (keyOrCallback === undefined) {
				isMatch = true;
			} else if (typeof keyOrCallback === 'function') {
				isMatch = keyOrCallback(items[i] as T, keys[i]);
			} else if (value !== undefined) {
				// biome-ignore lint/suspicious/noDoubleEquals: Laravel loose comparison
				isMatch = dataGet(items[i], keyOrCallback) == value;
			} else {
				isMatch = Boolean(dataGet(items[i], keyOrCallback));
			}

			if (isMatch) {
				matches.push(items[i] as T);
			}
		}

		if (matches.length === 0) {
			throw new ItemNotFoundException('No item found matching the given criteria.');
		}

		if (matches.length > 1) {
			throw new MultipleItemsFoundException(matches.length);
		}

		return matches[0];
	},
};
