/**
 * Higher-order messaging proxy for Collection.
 * Enables syntax like: collect(users).map.name
 */

import type { CoreCollection } from './Collection.ts';
import { type CollectionKind, isCollection } from './types.ts';

export { isCollection };

type ProxyableMethod =
	| 'average'
	| 'avg'
	| 'contains'
	| 'doesntContain'
	| 'each'
	| 'every'
	| 'filter'
	| 'first'
	| 'flatMap'
	| 'groupBy'
	| 'keyBy'
	| 'last'
	| 'map'
	| 'max'
	| 'min'
	| 'partition'
	| 'reject'
	| 'skipUntil'
	| 'skipWhile'
	| 'some'
	| 'sortBy'
	| 'sortByDesc'
	| 'sum'
	| 'takeUntil'
	| 'takeWhile'
	| 'unique';

const PROXYABLE_METHODS = new Set<ProxyableMethod>([
	'average',
	'avg',
	'contains',
	'doesntContain',
	'each',
	'every',
	'filter',
	'first',
	'flatMap',
	'groupBy',
	'keyBy',
	'last',
	'map',
	'max',
	'min',
	'partition',
	'reject',
	'skipUntil',
	'skipWhile',
	'some',
	'sortBy',
	'sortByDesc',
	'sum',
	'takeUntil',
	'takeWhile',
	'unique',
]);

const BYPASS_PROPERTIES = new Set<string | symbol>([
	'then',
	'catch',
	'finally',
	'constructor',
	'prototype',
	'toJSON',
	'inspect',
	'nodeType',
	'asymmetricMatch',
	'$$typeof',
]);

// biome-ignore lint/suspicious/noExplicitAny: generic collection interface
type AnyCollection = CoreCollection<any, CollectionKind>;
type MacroGetter = (name: string) => ((...args: unknown[]) => unknown) | undefined;
// biome-ignore lint/suspicious/noExplicitAny: handler functions need flexibility
type HigherOrderHandler<T> = (collection: AnyCollection, callback: (item: T) => unknown) => any;

function createHigherOrderHandlers<T>(): Record<string, HigherOrderHandler<T>> {
	return {
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		map: (c: any, cb) => c.map(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		flatMap: (c: any, cb) => c.flatMap(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		filter: (c: any, cb) => c.filter((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		reject: (c: any, cb) => c.reject((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		sortBy: (c: any, cb) => c.sortBy(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		sortByDesc: (c: any, cb) => c.sortByDesc(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		groupBy: (c: any, cb) => c.groupBy(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		keyBy: (c: any, cb) => c.keyBy(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		unique: (c: any, cb) => c.unique(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		sum: (c: any, cb) => c.sum(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		avg: (c: any, cb) => c.avg(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		average: (c: any, cb) => c.avg(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		min: (c: any, cb) => c.min(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		max: (c: any, cb) => c.max(cb),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		contains: (c: any, cb) => c.contains((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		some: (c: any, cb) => c.contains((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		every: (c: any, cb) => c.every((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		doesntContain: (c: any, cb) => !c.contains((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		each: (c: any, cb) => {
			c.each(cb);
			return c;
		},
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		first: (c: any, cb) => c.first((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		last: (c: any, cb) => c.last((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		partition: (c: any, cb) => c.partition((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		skipUntil: (c: any, cb) => c.skipUntil((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		skipWhile: (c: any, cb) => c.skipWhile((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		takeUntil: (c: any, cb) => c.takeUntil((item: T) => Boolean(cb(item))),
		// biome-ignore lint/suspicious/noExplicitAny: dynamic dispatch
		takeWhile: (c: any, cb) => c.takeWhile((item: T) => Boolean(cb(item))),
	};
}

function createHigherOrderProxy<T, TReturn>(
	collection: AnyCollection,
	method: ProxyableMethod,
	wrapResult?: (c: AnyCollection) => unknown,
	collectFn?: (items: unknown) => AnyCollection,
): TReturn {
	const handlers = createHigherOrderHandlers<T>();
	const handler = handlers[method];

	const proxyTarget = {} as object;

	return new Proxy(proxyTarget, {
		get: (_, property: string | symbol) => {
			if (typeof property === 'symbol' || BYPASS_PROPERTIES.has(property)) {
				return undefined;
			}

			const propertyCallback = (item: T) => {
				if (item == null) return undefined;
				return (item as Record<string, unknown>)[property];
			};

			const propertyResult = handler(collection, propertyCallback);

			if (
				propertyResult === null ||
				propertyResult === undefined ||
				typeof propertyResult === 'number' ||
				typeof propertyResult === 'boolean' ||
				typeof propertyResult === 'string'
			) {
				return propertyResult;
			}

			const wrappedResult =
				isCollection(propertyResult) && wrapResult ? wrapResult(propertyResult as AnyCollection) : propertyResult;

			const methodInvoker = (...args: unknown[]) => {
				const methodResult = handler(collection, (item: T) => {
					if (item == null) return undefined;

					const member = (item as Record<string, unknown>)[property];
					if (typeof member === 'function') {
						return (member as (...a: unknown[]) => unknown).apply(item, args);
					}

					if (typeof item === 'object' && collectFn) {
						const wrapped = collectFn(item);
						const collectionMethod = (wrapped as unknown as Record<string, unknown>)[property];
						if (typeof collectionMethod === 'function') {
							const result = (collectionMethod as (...a: unknown[]) => unknown).apply(wrapped, args);
							return isCollection(result) ? result.all() : result;
						}
					}

					return member;
				});
				if (isCollection(methodResult) && wrapResult) {
					return wrapResult(methodResult as AnyCollection);
				}
				return methodResult;
			};

			return new Proxy(methodInvoker, {
				get: (_, resultProp: string | symbol) => {
					if (resultProp === Symbol.toPrimitive) return () => wrappedResult;
					if (resultProp === 'valueOf') return () => wrappedResult;
					if (resultProp === 'toString') return () => String(wrappedResult);
					if (typeof resultProp === 'symbol') {
						return (wrappedResult as Record<symbol, unknown>)?.[resultProp];
					}
					return (wrappedResult as Record<string, unknown>)?.[resultProp];
				},
				apply: (target, _, args) => target(...args),
				getPrototypeOf: () => Object.getPrototypeOf(wrappedResult),
				has: (_, prop) => prop in (wrappedResult as object),
			});
		},
	}) as TReturn;
}

/** Wraps a collection with higher-order messaging proxy */
export function wrapWithProxy<T, CK extends CollectionKind>(
	collection: CoreCollection<T, CK>,
	getMacro: MacroGetter,
	collectFn?: (items: unknown) => AnyCollection,
): CoreCollection<T, CK> {
	const wrapResult = (c: AnyCollection) => wrapWithProxy(c as CoreCollection<T, CK>, getMacro, collectFn);

	return new Proxy(collection, {
		get(target, prop: string | symbol, receiver) {
			if (typeof prop === 'symbol') {
				const value = Reflect.get(target, prop, target);
				if (typeof value === 'function') {
					return value.bind(target);
				}
				return value;
			}
			if (BYPASS_PROPERTIES.has(prop)) {
				return Reflect.get(target, prop, receiver);
			}

			const macro = getMacro(prop as string);
			if (macro) {
				return function (this: CoreCollection<T, CK>, ...args: unknown[]) {
					const result = macro.apply(target, args);
					if (isCollection(result)) {
						// biome-ignore lint/suspicious/noExplicitAny: hasPendingOps check
						const coll = result as any;
						if (coll.hasPendingOps?.()) return result;
						return wrapResult(result as AnyCollection);
					}
					return result;
				};
			}

			const value = Reflect.get(target, prop, target);

			if (!PROXYABLE_METHODS.has(prop as ProxyableMethod)) {
				if (typeof value === 'function') {
					return function (this: CoreCollection<T, CK>, ...args: unknown[]) {
						const result = value.apply(target, args);
						if (result === target) {
							return receiver;
						}
						if (isCollection(result)) {
							// biome-ignore lint/suspicious/noExplicitAny: hasPendingOps check
							const coll = result as any;
							if (coll.hasPendingOps?.()) return result;
							return wrapResult(result as AnyCollection);
						}
						return result;
					};
				}
				return value;
			}

			let higherOrderProxy: Record<string, unknown> | null = null;

			const callableProxy = function (this: CoreCollection<T, CK>, ...args: unknown[]) {
				const result = (value as (...a: unknown[]) => unknown).apply(target, args);
				if (isCollection(result)) {
					// biome-ignore lint/suspicious/noExplicitAny: hasPendingOps check
					const coll = result as any;
					if (coll.hasPendingOps?.()) return result;
					return wrapResult(result as AnyCollection);
				}
				return result;
			};

			return new Proxy(callableProxy, {
				get(_, accessProp: string | symbol) {
					if (typeof accessProp === 'symbol') return undefined;
					if (accessProp === 'length') return (value as (...a: unknown[]) => unknown).length;
					if (accessProp === 'call') return Function.prototype.call.bind(callableProxy);
					if (accessProp === 'apply') return Function.prototype.apply.bind(callableProxy);
					if (accessProp === 'bind') return Function.prototype.bind.bind(callableProxy);

					if (!higherOrderProxy) {
						higherOrderProxy = createHigherOrderProxy<T, Record<string, unknown>>(
							target as AnyCollection,
							prop as ProxyableMethod,
							wrapResult,
							collectFn,
						);
					}

					return higherOrderProxy[accessProp];
				},

				apply(_target, _thisArg, args) {
					const result = (value as (...a: unknown[]) => unknown).apply(target, args);
					if (isCollection(result)) {
						return wrapResult(result as AnyCollection);
					}
					return result;
				},
			});
		},
	}) as CoreCollection<T, CK>;
}
