/**
 * lazy method - convert to LazyCollection for deferred processing.
 */

import type { CollectionKind, CoreCollection, MethodDefinition, ProxiedLazyCollection } from '#core';
import { lazy } from '#core/LazyCollection.ts';

export const lazyMethod: MethodDefinition<'lazy'> = {
	name: 'lazy',
	chainable: false,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): ProxiedLazyCollection<T> {
		// Check if source was already transferred
		if (this.isSourceTransferred?.()) {
			throw new Error('Collection source was already consumed or transferred.');
		}

		// For generator/iterable-backed collections, transfer the source itself
		const source = this.getSource?.();
		if (source !== null && source !== undefined) {
			this.markSourceTransferred?.();
			return lazy(source as Iterable<T> | (() => Generator<T>));
		}

		// For array-backed collections, pass the items
		const items = this.getArrayItems() ?? Object.values(this.getItems());
		return lazy(items);
	},
};

export const lazyFirstMethod: MethodDefinition<'lazyFirst'> = {
	name: 'lazyFirst',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback?: (value: T, key: number) => boolean,
	): T | undefined {
		const arr = this.getArrayItems();
		const items = arr ?? Object.values(this.getItems());

		if (!callback) return items[0];

		for (let i = 0; i < items.length; i++) {
			if (callback(items[i], i)) return items[i];
		}

		return undefined;
	},
};
