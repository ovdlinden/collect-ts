/**
 * pad/splice methods - array manipulation.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const padMethod: MethodDefinition<'pad'> = {
	name: 'pad',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, size: number, value: T): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const items = arr ? [...arr] : Object.values(this.getItems());

		const absSize = Math.abs(size);
		if (items.length >= absSize) {
			return this.newInstance(items) as CoreCollection<T, CK>;
		}

		const padding = Array(absSize - items.length).fill(value);

		if (size < 0) {
			return this.newInstance([...padding, ...items]) as CoreCollection<T, CK>;
		}

		return this.newInstance([...items, ...padding]) as CoreCollection<T, CK>;
	},
};

export const spliceMethod: MethodDefinition<'splice'> = {
	name: 'splice',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		start: number,
		deleteCount?: number,
		replacement?: T | T[],
	): CoreCollection<T, CK> {
		// Convert single replacement to array
		const replacementArray: T[] =
			replacement !== undefined ? (Array.isArray(replacement) ? replacement : [replacement]) : [];

		const splice = (values: T[]): T[] =>
			deleteCount === undefined ? values.splice(start) : values.splice(start, deleteCount, ...replacementArray);

		const arr = this.getArrayItems();
		if (arr !== null) {
			return this.newInstance(splice(arr)) as CoreCollection<T, CK>;
		}

		// Keyed storage: splice the values, then renumber the remaining keys in place
		const items = this.getItems() as Record<string, T>;
		const values = Object.values(items);
		const removed = splice(values);
		for (const key of Object.keys(items)) delete items[key];
		values.forEach((value, index) => {
			items[String(index)] = value;
		});

		return this.newInstance(removed) as CoreCollection<T, CK>;
	},
};
