/**
 * replace methods - value replacement operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

function collectableToRecord<T>(items: Record<string, T> | CoreCollection<T, CollectionKind>): Record<string, T> {
	if ('all' in items && typeof (items as CoreCollection<T, CollectionKind>).all === 'function') {
		return (items as CoreCollection<T, CollectionKind>).all() as Record<string, T>;
	}
	return items as Record<string, T>;
}

export const replaceMethod: MethodDefinition<'replace'> = {
	name: 'replace',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, T> | CoreCollection<T, CollectionKind>,
	): CoreCollection<T, CK> {
		const other = collectableToRecord(items);
		const selfItems = this.getItems();

		const result: Record<string, T> = {};
		for (const [key, value] of Object.entries(selfItems)) {
			result[key] = key in other ? other[key] : value;
		}
		for (const [key, value] of Object.entries(other)) {
			if (!(key in result)) {
				result[key] = value;
			}
		}

		const arr = this.getArrayItems();
		return this.newInstance(result, arr === null) as CoreCollection<T, CK>;
	},
};

export const replaceRecursiveMethod: MethodDefinition<'replaceRecursive'> = {
	name: 'replaceRecursive',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, unknown> | CoreCollection<unknown, CollectionKind>,
	): CoreCollection<unknown, CK> {
		const other = collectableToRecord(items as CoreCollection<unknown, CollectionKind>) as Record<string, unknown>;

		const replaceDeep = (target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> => {
			const result = { ...target };
			for (const key of Object.keys(source)) {
				if (
					typeof result[key] === 'object' &&
					result[key] !== null &&
					typeof source[key] === 'object' &&
					source[key] !== null
				) {
					result[key] = replaceDeep(result[key] as Record<string, unknown>, source[key] as Record<string, unknown>);
				} else {
					result[key] = source[key];
				}
			}
			return result;
		};

		const selfItems = this.getItems() as unknown as Record<string, unknown>;
		const arr = this.getArrayItems();

		return this.newInstance(replaceDeep(selfItems, other), arr === null) as CoreCollection<unknown, CK>;
	},
};
