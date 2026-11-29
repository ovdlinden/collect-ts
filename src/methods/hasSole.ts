/**
 * hasMany/hasSole methods - count-based checks.
 */

import type { CollectionKey, CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { operatorForWhere } from '#core/utils.ts';

function useAsCallable<T>(value: unknown): value is (value: T, key: string | number) => boolean {
	return typeof value === 'function';
}

export const hasManyMethod: MethodDefinition<'hasMany'> = {
	name: 'hasMany',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean {
		if (operator !== undefined || value !== undefined) {
			const filter = operatorForWhere<T>(keyOrCallback as string, operator, value);
			let count = 0;
			const arr = this.getArrayItems();
			const items = arr ?? Object.values(this.getItems());
			for (let i = 0; i < items.length; i++) {
				const k = arr ? i : Object.keys(this.getItems())[i];
				if (filter(items[i], k)) {
					count++;
					if (count > 1) return true;
				}
			}
			return false;
		}

		if (keyOrCallback) {
			const filter = useAsCallable<T>(keyOrCallback)
				? keyOrCallback
				: operatorForWhere<T>(keyOrCallback as string, '=', true);
			let count = 0;
			const arr = this.getArrayItems();
			const items = arr ?? Object.values(this.getItems());
			for (let i = 0; i < items.length; i++) {
				const k = arr ? i : Object.keys(this.getItems())[i];
				if (filter(items[i], k)) {
					count++;
					if (count > 1) return true;
				}
			}
			return false;
		}

		return this.count() > 1;
	},
};

export const hasSoleMethod: MethodDefinition<'hasSole'> = {
	name: 'hasSole',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean {
		if (operator !== undefined || value !== undefined) {
			const filter = operatorForWhere<T>(keyOrCallback as string, operator, value);
			let count = 0;
			const arr = this.getArrayItems();
			const items = arr ?? Object.values(this.getItems());
			for (let i = 0; i < items.length; i++) {
				const k = arr ? i : Object.keys(this.getItems())[i];
				if (filter(items[i], k)) {
					count++;
					if (count > 1) return false;
				}
			}
			return count === 1;
		}

		if (keyOrCallback) {
			const filter = useAsCallable<T>(keyOrCallback)
				? keyOrCallback
				: operatorForWhere<T>(keyOrCallback as string, '=', true);
			let count = 0;
			const arr = this.getArrayItems();
			const items = arr ?? Object.values(this.getItems());
			for (let i = 0; i < items.length; i++) {
				const k = arr ? i : Object.keys(this.getItems())[i];
				if (filter(items[i], k)) {
					count++;
					if (count > 1) return false;
				}
			}
			return count === 1;
		}

		return this.count() === 1;
	},
};
