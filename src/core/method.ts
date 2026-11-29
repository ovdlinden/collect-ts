/**
 * Method dispatch system - self-describing tagged functions.
 *
 * Each method carries its dispatch behavior via a [DISPATCH] symbol,
 * eliminating the need for string-based dispatch tables.
 */

/** Symbol for dispatch behavior attached to methods */
export const DISPATCH: unique symbol = Symbol('dispatch');

/** Lazy iterator transform function */
export type LazyTransform<T = unknown, U = unknown> = ((source: Iterable<T>) => Generator<U>) & {
	/** The same transform in push form, when it has one (see {@link LazyStage}). */
	stage?: LazyStage;
};

/** Receives one value; returns false when no more values are wanted. */
export type LazySink = (value: unknown) => boolean;

/**
 * Push form of a lazy transform: given the sink downstream, return the sink this step
 * feeds. A LazyCollection whose steps all have one runs its terminal methods as one
 * loop over the source instead of a chain of generators. It must call the downstream
 * sink exactly when the generator would yield, and return false where the generator
 * would stop pulling from its source.
 */
export type LazyStage = (downstream: LazySink) => LazySink;

/** Dispatch handler signature - uses any for flexibility with LazyCollection/AsyncLazyCollection */
// biome-ignore lint/suspicious/noExplicitAny: dispatch handler needs flexibility across collection types
export type DispatchHandler = (collection: any, args: unknown[], proxy: unknown) => unknown;

/** Tagged function with dispatch behavior */
export interface TaggedFunction {
	[DISPATCH]: DispatchHandler;
}

/**
 * Check if a function has dispatch behavior attached.
 */
export function hasDispatch(fn: unknown): fn is TaggedFunction {
	return typeof fn === 'function' && DISPATCH in fn;
}

/**
 * Tag a method as lazy - streams through an iterator transform.
 *
 * The optional `stage` gives the same step in push form ({@link LazyStage}), so terminal
 * methods can run the whole chain as one loop; return null where it cannot match the
 * generator exactly, and the generator is used.
 *
 * @example
 * export const map = lazy((callback) => function* (source) {
 *   let i = 0;
 *   for (const item of source) yield callback(item, i++);
 * })(function map<T, U>(this: CoreCollection<T>, callback: (v: T, k: number) => U) {
 *   // Collection implementation...
 * });
 */
export const lazy =
	/* @__NO_SIDE_EFFECTS__ */
		<A extends unknown[]>(transform: (...args: A) => LazyTransform, stage?: (...args: A) => LazyStage | null) =>
		/* @__NO_SIDE_EFFECTS__ */
		// biome-ignore lint/suspicious/noExplicitAny: generic method signature needs flexibility
		<T extends (...args: any[]) => any>(fn: T): T => {
			(fn as unknown as TaggedFunction)[DISPATCH] = (
				// biome-ignore lint/suspicious/noExplicitAny: LazyCollection/AsyncLazyCollection
				collection: any,
				args: unknown[],
			) => {
				const step = transform(...(args as A));
				const push = stage?.(...(args as A));
				if (push) step.stage = push;
				return collection._wrapAndAddLazy(step);
			};
			return fn;
		};

/**
 * Tag a method as queued - stored for replay on materialize.
 * Used for operations that need the full collection (sort, shuffle, etc.)
 *
 * @example
 * export const sort = queue(function sort<T>(
 *   this: CoreCollection<T>,
 *   callback?: (a: T, b: T) => number
 * ) {
 *   // Collection implementation...
 * });
 */
// biome-ignore lint/suspicious/noExplicitAny: generic method signature needs flexibility
export const queue = /* @__NO_SIDE_EFFECTS__ */ <T extends (...args: any[]) => any>(fn: T): T => {
	(fn as unknown as TaggedFunction)[DISPATCH] = (
		// biome-ignore lint/suspicious/noExplicitAny: LazyCollection/AsyncLazyCollection
		collection: any,
		args: unknown[],
	) => collection._wrapAndQueue(fn, args);
	return fn;
};

/**
 * Tag a method as trait - calls fn with the proxy as `this`.
 * Used for methods that operate on the collection itself (tap, pipe, when, etc.)
 *
 * @example
 * export const tap = trait(function tap<T>(
 *   this: CoreCollection<T>,
 *   callback?: (c: CoreCollection<T>) => void
 * ) {
 *   if (callback) callback(this);
 *   return this;
 * });
 */
// biome-ignore lint/suspicious/noExplicitAny: generic method signature needs flexibility
export const trait = /* @__NO_SIDE_EFFECTS__ */ <T extends (...args: any[]) => any>(fn: T): T => {
	(fn as unknown as TaggedFunction)[DISPATCH] = (_collection: unknown, args: unknown[], proxy: unknown) =>
		fn.apply(proxy, args);
	return fn;
};

/**
 * Tag a method as terminal - materializes then calls fn.
 * Used for methods that return a non-collection value (sum, avg, first, etc.)
 *
 * @example
 * export const sum = terminal(function sum<T>(
 *   this: CoreCollection<T>,
 *   key?: string | ((item: T) => number)
 * ): number {
 *   // Collection implementation...
 * });
 */
// biome-ignore lint/suspicious/noExplicitAny: generic method signature needs flexibility
export const terminal = /* @__NO_SIDE_EFFECTS__ */ <T extends (...args: any[]) => any>(fn: T): T => {
	(fn as unknown as TaggedFunction)[DISPATCH] = (
		// biome-ignore lint/suspicious/noExplicitAny: LazyCollection/AsyncLazyCollection
		collection: any,
		args: unknown[],
	) => {
		// AsyncLazyCollection materialises to a Promise
		const materialized = collection._materialize();
		return materialized instanceof Promise
			? materialized.then((c: unknown) => fn.apply(c, args))
			: fn.apply(materialized, args);
	};
	return fn;
};
