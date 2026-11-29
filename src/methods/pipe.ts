/**
 * pipe/pipeInto/pipeThrough methods - pass collection through functions.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const pipeMethod: MethodDefinition<'pipe'> = {
	name: 'pipe',
	chainable: false,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (collection: CoreCollection<T, CK>) => U,
	): U {
		return callback(this);
	},
};

export const pipeIntoMethod: MethodDefinition<'pipeInto'> = {
	name: 'pipeInto',
	chainable: false,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		classConstructor: new (collection: CoreCollection<T, CK>) => U,
	): U {
		return new classConstructor(this);
	},
};

export const pipeThroughMethod: MethodDefinition<'pipeThrough'> = {
	name: 'pipeThrough',
	chainable: false,
	fn<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callbacks: Array<(value: unknown) => unknown>,
	): unknown {
		let result: unknown = this;
		for (const callback of callbacks) {
			result = callback(result);
		}
		return result;
	},
};
