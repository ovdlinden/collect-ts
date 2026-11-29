/**
 * when/unless conditional methods - execute callbacks based on conditions.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';

export const whenMethod: MethodDefinition<'when'> = {
	name: 'when',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		condition: boolean | ((collection: CoreCollection<T, CK>) => boolean),
		callback?: (collection: CoreCollection<T, CK>, value: boolean) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>, value: boolean) => U,
	): CoreCollection<T, CK> | U {
		const value = typeof condition === 'function' ? condition(this) : condition;

		if (value && callback) {
			return callback(this, value);
		}

		if (!value && defaultCallback) {
			return defaultCallback(this, value);
		}

		return this;
	},
};

export const unlessMethod: MethodDefinition<'unless'> = {
	name: 'unless',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		condition: boolean | ((collection: CoreCollection<T, CK>) => boolean),
		callback?: (collection: CoreCollection<T, CK>, value: boolean) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>, value: boolean) => U,
	): CoreCollection<T, CK> | U {
		const value = typeof condition === 'function' ? condition(this) : condition;

		if (!value && callback) {
			return callback(this, value);
		}

		if (value && defaultCallback) {
			return defaultCallback(this, value);
		}

		return this;
	},
};

export const whenEmptyMethod: MethodDefinition<'whenEmpty'> = {
	name: 'whenEmpty',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (collection: CoreCollection<T, CK>) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>) => U,
	): CoreCollection<T, CK> | U {
		// Delegate to when with isEmpty() check
		const isEmpty = this.count() === 0;

		if (isEmpty) {
			return callback(this);
		}

		if (defaultCallback) {
			return defaultCallback(this);
		}

		return this;
	},
};

export const whenNotEmptyMethod: MethodDefinition<'whenNotEmpty'> = {
	name: 'whenNotEmpty',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (collection: CoreCollection<T, CK>) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>) => U,
	): CoreCollection<T, CK> | U {
		const isNotEmpty = this.count() > 0;

		if (isNotEmpty) {
			return callback(this);
		}

		if (defaultCallback) {
			return defaultCallback(this);
		}

		return this;
	},
};

export const unlessEmptyMethod: MethodDefinition<'unlessEmpty'> = {
	name: 'unlessEmpty',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (collection: CoreCollection<T, CK>) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>) => U,
	): CoreCollection<T, CK> | U {
		return whenNotEmptyMethod.fn.call(this, callback, defaultCallback);
	},
};

export const unlessNotEmptyMethod: MethodDefinition<'unlessNotEmpty'> = {
	name: 'unlessNotEmpty',
	chainable: true,
	fn<T, U, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		callback: (collection: CoreCollection<T, CK>) => U,
		defaultCallback?: (collection: CoreCollection<T, CK>) => U,
	): CoreCollection<T, CK> | U {
		return whenEmptyMethod.fn.call(this, callback, defaultCallback);
	},
};
