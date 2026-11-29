/**
 * crossJoin/multiply methods - combinatorial operations.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

type Arrayable<T> = T[] | CoreCollection<T, CollectionKind>;

function arrayableToArray<T>(value: Arrayable<T>): T[] {
	if (Array.isArray(value)) return value;
	return value.toArray() as T[];
}

export const crossJoinMethod: MethodDefinition<'crossJoin'> = {
	name: 'crossJoin',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		...lists: Arrayable<U>[]
	): CoreCollection<(T | U)[], 'array'> {
		const arrays = lists.map((list) => arrayableToArray(list));
		const result: (T | U)[][] = [];
		const arr = this.getArrayItems();
		const values = arr ?? Object.values(this.getItems());

		const combine = (current: (T | U)[], remaining: unknown[][]): void => {
			if (remaining.length === 0) {
				result.push(current);
				return;
			}
			const [first, ...rest] = remaining;
			for (const item of first) {
				combine([...current, item as T | U], rest);
			}
		};

		combine([], [values, ...arrays]);
		return this.newInstance(result) as unknown as CoreCollection<(T | U)[], 'array'>;
	},
};

export const multiplyMethod: MethodDefinition<'multiply'> = {
	name: 'multiply',
	chainable: true,
	fn<T, CK extends CollectionKind>(this: CoreCollection<T, CK>, multiplier: number): CoreCollection<T, CK> {
		const arr = this.getArrayItems();
		const values = arr ?? Object.values(this.getItems());
		const result: T[] = [];

		for (let i = 0; i < multiplier; i++) {
			result.push(...values);
		}

		return this.newInstance(result) as CoreCollection<T, CK>;
	},
};
