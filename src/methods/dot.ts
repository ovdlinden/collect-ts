/**
 * dot/undot methods - flatten/expand dot notation.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const dotMethod: MethodDefinition<'dot'> = {
	name: 'dot',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<unknown, 'assoc'> {
		const result: Record<string, unknown> = {};

		const flatten = (obj: unknown, prefix = ''): void => {
			if (obj === null || typeof obj !== 'object') {
				result[prefix] = obj;
				return;
			}

			if (Array.isArray(obj)) {
				for (let i = 0; i < obj.length; i++) {
					flatten(obj[i], prefix ? `${prefix}.${i}` : String(i));
				}
				return;
			}

			for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
				flatten(value, prefix ? `${prefix}.${key}` : key);
			}
		};

		const items = this.getItems();
		flatten(items);

		return this.newInstance(result, true) as unknown as CoreCollection<unknown, 'assoc'>;
	},
};

export const undotMethod: MethodDefinition<'undot'> = {
	name: 'undot',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>): CoreCollection<unknown, 'assoc'> {
		const result: Record<string, unknown> = {};
		const items = this.getItems();

		for (const [key, value] of Object.entries(items)) {
			const parts = key.split('.');
			let current: Record<string, unknown> = result;

			for (let i = 0; i < parts.length - 1; i++) {
				const part = parts[i];
				if (!(part in current)) {
					current[part] = {};
				}
				current = current[part] as Record<string, unknown>;
			}

			current[parts[parts.length - 1]] = value;
		}

		return this.newInstance(result, true) as unknown as CoreCollection<unknown, 'assoc'>;
	},
};
