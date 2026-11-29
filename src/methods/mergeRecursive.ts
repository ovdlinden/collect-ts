/**
 * mergeRecursive method - deep merge of nested objects.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

function collectableToRecord<T>(items: Record<string, T> | CoreCollection<T, CollectionKind>): Record<string, T> {
	if ('all' in items && typeof (items as CoreCollection<T, CollectionKind>).all === 'function') {
		return (items as CoreCollection<T, CollectionKind>).all() as Record<string, T>;
	}
	return items as Record<string, T>;
}

export const mergeRecursiveMethod: MethodDefinition<'mergeRecursive'> = {
	name: 'mergeRecursive',
	chainable: true,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		items: Record<string, unknown> | CoreCollection<unknown, CollectionKind>,
	): CoreCollection<unknown, CK> {
		const other = collectableToRecord(items as CoreCollection<unknown, CollectionKind>) as Record<string, unknown>;

		const mergeDeep = (target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> => {
			const result = { ...target };
			for (const key of Object.keys(source)) {
				if (
					typeof result[key] === 'object' &&
					result[key] !== null &&
					typeof source[key] === 'object' &&
					source[key] !== null
				) {
					result[key] = mergeDeep(result[key] as Record<string, unknown>, source[key] as Record<string, unknown>);
				} else {
					result[key] = source[key];
				}
			}
			return result;
		};

		const selfItems = this.getItems() as unknown as Record<string, unknown>;
		const arr = this.getArrayItems();

		return this.newInstance(mergeDeep(selfItems, other), arr === null) as CoreCollection<unknown, CK>;
	},
};
