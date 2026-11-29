/**
 * mapToDictionary/mapToGroups methods.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const mapToDictionaryMethod: MethodDefinition<'mapToDictionary'> = {
	name: 'mapToDictionary',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: string) => [string, U],
	): CoreCollection<U[], 'assoc'> {
		const arr = this.getArrayItems();
		const dictionary: Record<string, U[]> = {};

		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				const [dictKey, dictValue] = callback(arr[i], String(i));
				if (!dictionary[dictKey]) {
					dictionary[dictKey] = [];
				}
				dictionary[dictKey].push(dictValue);
			}
		} else {
			for (const [key, value] of Object.entries(this.getItems())) {
				const [dictKey, dictValue] = callback(value, key);
				if (!dictionary[dictKey]) {
					dictionary[dictKey] = [];
				}
				dictionary[dictKey].push(dictValue);
			}
		}

		return this.newInstance(dictionary, true) as unknown as CoreCollection<U[], 'assoc'>;
	},
};

export const mapToGroupsMethod: MethodDefinition<'mapToGroups'> = {
	name: 'mapToGroups',
	chainable: true,
	fn<T, K extends string, V, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (value: T, key: string) => [K, V],
	): CoreCollection<CoreCollection<V, 'array'>, 'assoc'> {
		const arr = this.getArrayItems();
		const dictionary: Record<string, V[]> = {};

		if (arr !== null) {
			for (let i = 0; i < arr.length; i++) {
				const [dictKey, dictValue] = callback(arr[i], String(i));
				if (!dictionary[dictKey]) {
					dictionary[dictKey] = [];
				}
				dictionary[dictKey].push(dictValue);
			}
		} else {
			for (const [key, value] of Object.entries(this.getItems())) {
				const [dictKey, dictValue] = callback(value, key);
				if (!dictionary[dictKey]) {
					dictionary[dictKey] = [];
				}
				dictionary[dictKey].push(dictValue);
			}
		}

		const groups: Record<string, CoreCollection<V, 'array'>> = {};
		for (const [key, values] of Object.entries(dictionary)) {
			groups[key] = this.newInstance(values) as unknown as CoreCollection<V, 'array'>;
		}

		return this.newInstance(groups, true) as unknown as CoreCollection<CoreCollection<V, 'array'>, 'assoc'>;
	},
};
