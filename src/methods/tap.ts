/**
 * tap method - Category B (method only)
 *
 * tap is only useful in fluent chains, so no standalone export.
 *
 * @example
 * collect(users)
 *   .filter(u => u.active)
 *   .tap(c => console.log('Active users:', c.count()))
 *   .map(u => u.name);
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '../core/index.js';
import { trait } from '../core/method.js';

/**
 * Method implementation with trait dispatch attached.
 * Trait methods work on the proxy itself, not the underlying collection.
 */
const tapFn = /* @__PURE__ */ trait(function tap<T, CK extends CollectionKind>(
	this: CoreCollection<T, CK>,
	callback?: (collection: CoreCollection<T, CK>) => void,
): CoreCollection<T, CK> {
	if (callback) {
		callback(this);
	}
	return this;
});

/**
 * Method definition for Collection attachment.
 * Pass the collection to a callback without modifying it.
 */
export const tapMethod: MethodDefinition<'tap'> = {
	name: 'tap',
	chainable: true,
	fn: tapFn,
};

export default tapMethod;
