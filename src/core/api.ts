/**
 * Public type surface of the full Collection: every method signature, the
 * higher-order proxy types and the collect() function type.
 *
 * Runtime implementations live in src/methods/; CoreCollection stays minimal and
 * `Collection` is CoreCollection with all methods attached (see collect.ts).
 */

import type { WithCollection } from '#methods/with.ts';
import { CoreCollection } from './Collection.ts';
import type { ProxiedAsyncLazyCollection, ProxiedLazyCollection } from './LazyCollection.ts';
import type {
	Arrayable,
	Collapse,
	Collectable,
	CollectInput,
	CollectionKey,
	CollectionKind,
	CollectionParam,
	FlattenDepth,
	Path,
	PathValue,
	ValueRetriever,
	WhereOperator,
} from './types.ts';

type NonNullableItem<T> = T extends null | undefined ? never : T;

/** A value `mapSpread` and `eachSpread` spread from an item: one of its elements when it is an array. */
type SpreadElement<T> = T extends readonly (infer E)[] ? E : unknown;

type PropertyKeys<T> =
	NonNullableItem<T> extends never
		? never
		: {
				[K in keyof NonNullableItem<T>]: NonNullableItem<T>[K] extends (...args: never[]) => unknown ? never : K;
			}[keyof NonNullableItem<T>];

type MethodKeys<T> =
	NonNullableItem<T> extends never
		? never
		: {
				[K in keyof NonNullableItem<T>]: NonNullableItem<T>[K] extends (...args: never[]) => unknown ? K : never;
			}[keyof NonNullableItem<T>];

type HigherOrderMapProxy<T, CK extends CollectionKind> = {
	readonly [K in PropertyKeys<T>]: ProxiedCollection<NonNullableItem<T>[K], CK>;
} & {
	readonly [K in MethodKeys<T>]: NonNullableItem<T>[K] extends (...args: infer A) => infer R
		? (...args: A) => ProxiedCollection<R, CK>
		: never;
};

type HigherOrderFilterProxy<T, CK extends CollectionKind> = {
	readonly [K in PropertyKeys<T>]: ProxiedCollection<T, CK>;
} & {
	readonly [K in MethodKeys<T>]: NonNullableItem<T>[K] extends (...args: infer A) => unknown
		? (...args: A) => ProxiedCollection<T, CK>
		: never;
};

type HigherOrderAggregateProxy<T, R> = { readonly [K in PropertyKeys<T>]: R } & {
	readonly [K in MethodKeys<T>]: NonNullableItem<T>[K] extends (...args: infer A) => unknown
		? (...args: A) => R
		: never;
};

type HigherOrderEachProxy<T, CK extends CollectionKind> = {
	readonly [K in PropertyKeys<T>]: ProxiedCollection<T, CK>;
} & {
	readonly [K in MethodKeys<T>]: NonNullableItem<T>[K] extends (...args: infer A) => unknown
		? (...args: A) => ProxiedCollection<T, CK>
		: never;
};

type CallableHigherOrderMap<T, CK extends CollectionKind> = (<U>(
	callback: (value: T, key: CollectionKey<CK>) => U,
) => ProxiedCollection<U, CK>) & {
	call<U>(thisArg: unknown, callback: (value: T, key: CollectionKey<CK>) => U): ProxiedCollection<U, CK>;
	apply<U>(thisArg: unknown, args: [(value: T, key: CollectionKey<CK>) => U]): ProxiedCollection<U, CK>;
	bind(thisArg: unknown): <U>(callback: (value: T, key: CollectionKey<CK>) => U) => ProxiedCollection<U, CK>;
} & ([T] extends [never] ? object : HigherOrderMapProxy<T, CK>);

type CallableHigherOrderFilter<T, CK extends CollectionKind> = ((
	callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
) => ProxiedCollection<T, CK>) & {
	call(
		thisArg: unknown,
		callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
	): ProxiedCollection<T, CK>;
	apply(
		thisArg: unknown,
		args: [((value: T, key: CollectionKey<CK>) => unknown) | keyof T] | [],
	): ProxiedCollection<T, CK>;
	bind(
		thisArg: unknown,
	): (callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T) => ProxiedCollection<T, CK>;
} & ([T] extends [never] ? object : HigherOrderFilterProxy<T, CK>);

type CallableHigherOrderAggregate<T, R, CK extends CollectionKind> = ((
	keyOrCallback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
) => R) & {
	call(thisArg: unknown, keyOrCallback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T): R;
	apply(thisArg: unknown, args: [((value: T, key: CollectionKey<CK>) => unknown) | keyof T] | []): R;
	bind(thisArg: unknown): (keyOrCallback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T) => R;
} & ([T] extends [never] ? object : HigherOrderAggregateProxy<T, R>);

type CallableHigherOrderEach<T, CK extends CollectionKind> = ((
	callback: (value: T, key: CollectionKey<CK>) => undefined | false,
) => ProxiedCollection<T, CK>) & {
	call(thisArg: unknown, callback: (value: T, key: CollectionKey<CK>) => undefined | false): ProxiedCollection<T, CK>;
	apply(thisArg: unknown, args: [(value: T, key: CollectionKey<CK>) => undefined | false]): ProxiedCollection<T, CK>;
	bind(
		thisArg: unknown,
	): (callback: (value: T, key: CollectionKey<CK>) => undefined | false) => ProxiedCollection<T, CK>;
} & ([T] extends [never] ? object : HigherOrderEachProxy<T, CK>);

type HigherOrderFirstProxy<T> = { readonly [K in PropertyKeys<T>]: T | undefined };

type CallableHigherOrderFirst<T, CK extends CollectionKind> = ((
	callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
	defaultValue?: T,
) => T | undefined) & {
	call(
		thisArg: unknown,
		callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
		defaultValue?: T,
	): T | undefined;
	apply(thisArg: unknown, args: [((value: T, key: CollectionKey<CK>) => unknown) | keyof T, T?] | []): T | undefined;
	bind(
		thisArg: unknown,
	): (callback?: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T, defaultValue?: T) => T | undefined;
} & ([T] extends [never] ? object : HigherOrderFirstProxy<T>);

type HigherOrderPartitionProxy<T, CK extends CollectionKind> = {
	readonly [K in PropertyKeys<T>]: [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>];
} & {
	readonly [K in MethodKeys<T>]: NonNullableItem<T>[K] extends (...args: infer A) => unknown
		? (...args: A) => [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>]
		: never;
};

type CallableHigherOrderPartition<T, CK extends CollectionKind> = ((
	callback: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
) => [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>]) & {
	call(
		thisArg: unknown,
		callback: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
	): [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>];
	apply(
		thisArg: unknown,
		args: [((value: T, key: CollectionKey<CK>) => unknown) | keyof T],
	): [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>];
	bind(
		thisArg: unknown,
	): (
		callback: ((value: T, key: CollectionKey<CK>) => unknown) | keyof T,
	) => [ProxiedCollection<T, CK>, ProxiedCollection<T, CK>];
} & ([T] extends [never] ? object : HigherOrderPartitionProxy<T, CK>);

type Items<T> = Record<string, T> | T[];

/**
 * Interface for user-defined macros. Extend via module augmentation:
 * @example
 * ```ts
 * declare module 'collect-ts' {
 *   interface CollectionMacros<_T> {
 *     toUpper: _T extends string ? () => ProxiedCollection<string> : never;
 *   }
 * }
 * ```
 */
export interface CollectionMacros<_T> {
	readonly [key: string]: ((...args: never[]) => unknown) | undefined;
}

/**
 * Collection with higher-order messaging. Methods like map, filter work as
 * both callable methods (users.map(fn)) and property accessors (users.map.name).
 */
export type ProxiedCollection<T, CK extends CollectionKind = 'array'> = Collection<T, CK> &
	CollectionParam<T> &
	CollectionMacros<T> & {
		map: CallableHigherOrderMap<T, CK>;
		filter: CallableHigherOrderFilter<T, CK>;
		reject: CallableHigherOrderFilter<T, CK>;
		each: CallableHigherOrderEach<T, CK>;
		sum: CallableHigherOrderAggregate<T, number, CK>;
		avg: CallableHigherOrderAggregate<T, number | null, CK>;
		min: CallableHigherOrderAggregate<T, number | null, CK>;
		max: CallableHigherOrderAggregate<T, number | null, CK>;
		sortBy: CallableHigherOrderFilter<T, CK>;
		sortByDesc: CallableHigherOrderFilter<T, CK>;
		groupBy: CallableHigherOrderMap<T, CK>;
		keyBy: CallableHigherOrderFilter<T, CK>;
		unique: CallableHigherOrderFilter<T, CK>;
		flatMap: CallableHigherOrderMap<T, CK>;
		contains: CallableHigherOrderAggregate<T, boolean, CK>;
		every: CallableHigherOrderAggregate<T, boolean, CK>;
		some: CallableHigherOrderAggregate<T, boolean, CK>;
		doesntContain: CallableHigherOrderAggregate<T, boolean, CK>;
		partition: CallableHigherOrderPartition<T, CK>;
		first: CallableHigherOrderFirst<T, CK>;
		last: CallableHigherOrderFirst<T, CK>;
		takeWhile: CallableHigherOrderFilter<T, CK>;
		takeUntil: CallableHigherOrderFilter<T, CK>;
		skipWhile: CallableHigherOrderFilter<T, CK>;
		skipUntil: CallableHigherOrderFilter<T, CK>;
		average: CallableHigherOrderAggregate<T, number | null, CK>;
	};

/** @deprecated Use ProxiedCollection<T, 'array'> instead */
export type ProxiedArrayCollection<T> = ProxiedCollection<T, 'array'>;

/**
 * Interface for collect.lazy() with static factory methods.
 */
export interface LazyCollectFunction {
	<T>(source: Iterable<T> | (() => Generator<T>)): ProxiedLazyCollection<T>;
	range(from: number, to: number): ProxiedLazyCollection<number>;
	times(n: number): ProxiedLazyCollection<number>;
	times<T>(n: number, callback: (index: number) => T): ProxiedLazyCollection<T>;
	empty<T>(): ProxiedLazyCollection<T>;
}

/**
 * Interface for collect.async() with static factory methods.
 */
export interface AsyncCollectFunction {
	<T>(source: T[]): ProxiedAsyncLazyCollection<T>;
	<T>(source: Iterable<T>): ProxiedAsyncLazyCollection<T>;
	<T>(source: AsyncIterable<T>): ProxiedAsyncLazyCollection<T>;
	<T>(source: () => Generator<T>): ProxiedAsyncLazyCollection<T>;
	<T>(source: () => AsyncGenerator<T>): ProxiedAsyncLazyCollection<T>;
	range(from: number, to: number): ProxiedAsyncLazyCollection<number>;
	times(n: number): ProxiedAsyncLazyCollection<number>;
	times<T>(n: number, callback: (index: number) => T): ProxiedAsyncLazyCollection<T>;
	empty<T>(): ProxiedAsyncLazyCollection<T>;
}

/**
 * Interface for the collect function with lazy and async entry points.
 */
export interface CollectFunction {
	<T>(items: T[]): ProxiedCollection<T, 'array'>;
	<T>(items: readonly T[]): ProxiedCollection<T, 'array'>;
	<T>(items: Record<string, T>): ProxiedCollection<T, 'assoc'>;
	<T>(items: Collection<T, CollectionKind>): ProxiedCollection<T, 'array'>;
	<T>(items: Iterable<T>): ProxiedCollection<T, 'array'>;
	<T>(items: () => Generator<T>): ProxiedCollection<T, 'array'>;
	<T>(): ProxiedCollection<T, 'array'>;
	/**
	 * Create a lazy collection for deferred evaluation.
	 * @see https://laravel.com/docs/collections#lazy-collections
	 */
	lazy: LazyCollectFunction;
	/**
	 * Create an async lazy collection for async iteration.
	 * @see https://laravel.com/docs/collections#lazy-collections
	 */
	async: AsyncCollectFunction;
	/**
	 * Find the first item matching a predicate without creating Collection.
	 * Zero allocation overhead - as fast as native Array.find.
	 */
	/**
	 * Filter items without creating Collection.
	 * Zero allocation overhead - as fast as native Array.filter.
	 */
	/**
	 * Map items without creating Collection.
	 * Zero allocation overhead - as fast as native Array.map.
	 */
	/**
	 * Take first n items without creating Collection.
	 * Zero allocation overhead.
	 */
	/**
	 * Sum values without creating Collection.
	 * Zero allocation overhead.
	 */
	/**
	 * Filter items by key/value without creating Collection.
	 * Zero allocation overhead - faster than native filter with callback.
	 */
	/**
	 * Extract values by key without creating Collection.
	 * Zero allocation overhead - faster than native map with callback.
	 */
	/**
	 * Average values without creating Collection.
	 * Zero allocation overhead.
	 */
	/**
	 * Group items by key without creating Collection.
	 * Zero allocation overhead.
	 */
	/**
	 * Index items by key without creating Collection.
	 * Zero allocation overhead.
	 */
	/**
	 * Get unique items without creating Collection.
	 * Zero allocation overhead.
	 */
}

/** Constructor and static helpers of {@link Collection}. */
export interface CollectionConstructor {
	new <T = unknown, CK extends CollectionKind = 'array'>(
		items?: CollectInput<T> | CoreCollection<T, CollectionKind>,
		isAssociative?: boolean,
	): Collection<T, CK>;
	// Like Array's prototype, typed loosely so `class Users extends Collection<User>` compiles
	// biome-ignore lint/suspicious/noExplicitAny: any item type, as for Array.prototype
	readonly prototype: Collection<any, CollectionKind>;
	macro(name: string, fn: (...args: never[]) => unknown): void;
	hasMacro(name: string): boolean;
	flushMacros(): void;
	getMacro(name: string): ((...args: unknown[]) => unknown) | undefined;
	/**
	 * Creates a collection from an array, an object or another collection.
	 *
	 * @param items - Array, object, or existing collection
	 * @returns New collection
	 *
	 * @example
	 * Collection.make([1, 2, 3])
	 * // → Collection [1, 2, 3]
	 *
	 * @example
	 * Collection.make({ name: 'Taylor', role: 'admin' })
	 * // → Collection { name: 'Taylor', role: 'admin' }
	 *
	 * @category Creating
	 * @group From values
	 */
	make<U>(items?: Items<U> | CollectionParam<U>): Collection<U>;
	/**
	 * Wraps a value in a collection. A collection comes back unchanged.
	 *
	 * @param value - Value to wrap
	 * @returns Collection containing the value
	 *
	 * @example
	 * Collection.wrap([1, 2, 3])
	 * // → Collection [1, 2, 3]
	 *
	 * @example A single value becomes a one-item collection:
	 * Collection.wrap('hello')
	 * // → Collection ['hello']
	 *
	 * @example A collection comes back unchanged:
	 * Collection.wrap(collect([1, 2]))
	 * // → Collection [1, 2]
	 *
	 * @category Creating
	 * @group From values
	 */
	wrap<U>(value: Iterable<U> | U): Collection<U>;
	/**
	 * Returns the items behind a collection. An array comes back unchanged.
	 *
	 * @param value - Collection or array to unwrap
	 * @returns Plain array
	 *
	 * @example
	 * Collection.unwrap(collect([1, 2, 3]))
	 * // → [1, 2, 3]
	 *
	 * @example
	 * Collection.unwrap([1, 2, 3])
	 * // → [1, 2, 3]
	 *
	 * @category Creating
	 * @group Back to plain values
	 */
	unwrap<U>(value: U[] | CollectionParam<U>): U[];
	/**
	 * Creates an empty collection, a typed starting point to build on.
	 *
	 * @returns Empty collection
	 *
	 * @example
	 * Collection.empty()
	 * // → Collection []
	 *
	 * @example With a type parameter, the collection is typed from the start:
	 * Collection.empty<string>()
	 * // → Collection []
	 *
	 * @category Creating
	 * @group From values
	 */
	empty<U>(): Collection<U>;
	/**
	 * Creates a collection of the integers from `from` to `to`, both included.
	 *
	 * The range counts up when `from` is below `to` and down otherwise.
	 *
	 * @param from - Start of range (inclusive)
	 * @param to - End of range (inclusive)
	 * @returns Collection of integers
	 *
	 * @example Counting up:
	 * Collection.range(1, 5)
	 * // → Collection [1, 2, 3, 4, 5]
	 *
	 * @example Counting down:
	 * Collection.range(5, 1)
	 * // → Collection [5, 4, 3, 2, 1]
	 *
	 * @see {@link times} - build a collection by calling a function n times
	 *
	 * @category Transforming
	 * @group Generating items
	 */
	range(from: number, to: number): Collection<number>;
	/**
	 * Creates a collection by calling the callback the given number of times.
	 *
	 * The callback receives the index, counting from 1. Without a callback, the
	 * result is the numbers 1 through n.
	 *
	 * @param number - How many times to call the callback
	 * @param callback - Function receiving the 1-based index
	 * @returns Collection of callback results
	 *
	 * @example With a callback:
	 * Collection.times(3, i => i * 2)
	 * // → Collection [2, 4, 6]
	 *
	 * @example Without a callback, the result counts from 1 to n:
	 * Collection.times(3)
	 * // → Collection [1, 2, 3]
	 *
	 * @see {@link range} - build a range between two numbers
	 *
	 * @category Transforming
	 * @group Generating items
	 */
	times(number: number): Collection<number>;
	times<U>(number: number, callback: (index: number) => U): Collection<U>;
	/**
	 * Creates a collection from a JSON string. An array becomes a list, an
	 * object a keyed collection.
	 *
	 * @param json - Valid JSON array or object string
	 * @returns Collection from parsed JSON
	 *
	 * @example
	 * Collection.fromJson('[1, 2, 3]')
	 * // → Collection [1, 2, 3]
	 *
	 * @example
	 * Collection.fromJson('{"a": 1, "b": 2}')
	 * // → Collection {a: 1, b: 2}
	 *
	 * @category Creating
	 * @group From values
	 */
	fromJson<U>(json: string): Collection<U>;
}

/**
 * Every Collection method beyond the minimal CoreCollection.
 *
 * Each `@categoryDescription` below opens a reference page. Keep its first
 * sentence on the tag's line: it becomes the page's description.
 *
 * @categoryDescription Creating Static helpers that build a collection from arrays, objects, JSON or another collection.
 * Call them on `Collection` itself, as in `Collection.make([1, 2, 3])`.
 *
 * @categoryDescription Finding Methods that read single items, keys or values out of a collection.
 * Most return a plain value instead of a new collection, and a few remove what they return.
 *
 * @categoryDescription Filtering Methods that keep some items and drop the rest, by callback, by key and value, by position or by uniqueness.
 * They return a new collection and leave the original as it is.
 *
 * @categoryDescription Transforming Methods that change the items, the keys or the shape of a collection.
 * Most return a new collection, and the ones that change the collection in place say so.
 *
 * @categoryDescription Grouping Methods that split a collection into groups by a key, a callback, a size or a condition.
 * The groups come back as collections, so you can keep chaining on each one.
 *
 * @categoryDescription Aggregating Methods that reduce a collection to one value: a count, a sum, an average or a joined string.
 * They end a chain, and most take a key or callback to aggregate a property of each item.
 *
 * @categoryDescription Sorting Methods that put the items in a new order, by value, by a key, by the keys or at random.
 * They return a new collection. Only the `sortKeys` methods keep the keys. The others return a list.
 *
 * @categoryDescription Combining Methods that combine a collection with other arrays or collections by merging, comparing or pairing them.
 * Diff and intersect methods compare values, keys or both, and the `Using` variants take your own compare callback.
 *
 * @categoryDescription Checking Methods that answer a yes-or-no question about a collection: whether it is empty, holds a value or has a key.
 * They return `true` or `false`, except `ensure`, which throws when an item has the wrong type.
 */
export interface CollectionMethods<T, CK extends CollectionKind = 'array'> {
	/**
	 * Returns the item at a key, or `undefined` when the key is missing. Pass a
	 * default value, or a callback that returns one, as the second argument.
	 *
	 * @param key - The key to retrieve
	 * @param defaultValue - Default value if key doesn't exist (can be a callback)
	 * @returns The value at the key, or the default value
	 *
	 * @example
	 * collect({ name: 'Taylor', role: 'Developer' })
	 *     .get('name')
	 * // → 'Taylor'
	 *
	 * @example With a default value:
	 * collect({ name: 'Taylor' })
	 *     .get('age', 25)
	 * // → 25
	 *
	 * @example With a callback, the default is computed only when the key is missing:
	 * collect({ name: 'Taylor' })
	 *     .get('age', () => Date.now())
	 * // → current timestamp
	 *
	 * @example A dot path reaches into nested items:
	 * collect({ user: { name: 'Taylor' } })
	 *     .get('user.name')
	 * // → 'Taylor'
	 *
	 * @see {@link pull} - get an item and remove it from the collection
	 * @see {@link first} - get the first item
	 *
	 * @category Finding
	 * @group By key
	 */
	get(key: string | number | null): T | undefined;
	get<D>(key: string | number | null, defaultValue: D | (() => D)): T | D;
	/**
	 * Returns the item at a key. When the key is missing, stores the default value
	 * under it and returns that. The collection changes in place.
	 *
	 * @param key - Key to retrieve or set
	 * @param value - Default value or callback to generate it
	 * @returns The existing or newly set value
	 *
	 * @example
	 * const collection = collect({ name: 'Taylor' })
	 * collection.getOrPut('age', 25)
	 * // → 25 (and collection now contains { name: 'Taylor', age: 25 })
	 *
	 * @example With a callback, the default is computed only when the key is missing:
	 * const collection = collect({ name: 'Taylor' })
	 * collection.getOrPut('timestamp', () => Date.now())
	 * // → current timestamp (computed only if key doesn't exist)
	 *
	 * @see {@link get} - read a key without storing a default
	 * @see {@link put} - set the value at a key
	 *
	 * @category Finding
	 * @group By key
	 */
	getOrPut<D = T>(key: string | number | null, value: D | (() => D) | null): T | D;
	/**
	 * Returns the first item, or the first item that passes the callback.
	 *
	 * When nothing matches, the result is the default value, or `undefined`
	 * without one.
	 *
	 * @param callback - Optional function to test each item
	 * @param defaultValue - Value to return if no item found (can be a factory function)
	 * @returns The first matching item, or undefined/default if not found
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .first()
	 * // → 1
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4])
	 *     .first(n => n > 2)
	 * // → 3
	 *
	 * @example With a default:
	 * collect([])
	 *     .first(null, 'default')
	 * // → 'default'
	 *
	 * @see {@link last} - get the last item instead
	 * @see {@link firstOrFail} - throw when no item matches
	 * @see {@link sole} - get the only item, throwing unless there is exactly one
	 * @see {@link firstWhere} - find by a key and value
	 *
	 * @category Finding
	 * @group First and last
	 */
	first<S extends T>(callback: (value: T, key: string) => value is S): S | undefined;
	first<S extends T, D>(callback: (value: T, key: string) => value is S, defaultValue: D | (() => D)): S | D;
	first(callback?: ((value: T, key: string) => boolean) | null): T | undefined;
	first<D>(callback: ((value: T, key: string) => boolean) | null | undefined, defaultValue: D | (() => D)): T | D;
	/**
	 * Returns the last item, or the last item that passes the callback.
	 *
	 * When nothing matches, the result is the default value, or `undefined`
	 * without one.
	 *
	 * @param callback - Optional function to test each item
	 * @param defaultValue - Value to return if no item found (can be a factory function)
	 * @returns The last matching item, or undefined/default if not found
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .last()
	 * // → 3
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4])
	 *     .last(n => n < 3)
	 * // → 2
	 *
	 * @see {@link first} - get the first item instead
	 * @see {@link pop} - remove and return the last item
	 *
	 * @category Finding
	 * @group First and last
	 */
	last<S extends T>(callback: (value: T, key: string) => value is S): S | undefined;
	last<S extends T, D>(callback: (value: T, key: string) => value is S, defaultValue: D | (() => D)): S | D;
	last(callback?: ((value: T, key: string) => boolean) | null): T | undefined;
	last<D>(callback: ((value: T, key: string) => boolean) | null | undefined, defaultValue: D | (() => D)): T | D;
	/**
	 * Returns the keys as a new collection. A list gives its indexes as strings.
	 *
	 * @returns Collection of keys
	 *
	 * @example For a keyed collection:
	 * collect({ a: 1, b: 2 }).keys()
	 * // → Collection ['a', 'b']
	 *
	 * @example For a list:
	 * collect([10, 20, 30]).keys()
	 * // → Collection ['0', '1', '2']
	 *
	 * @see {@link values} - get the values
	 * @see {@link has} - check whether a key exists
	 *
	 * @category Finding
	 * @group Keys and values
	 */
	keys(): Collection<string>;
	/**
	 * Returns the values as a list, with the keys reset to 0, 1, 2 and so on.
	 *
	 * @returns Collection of values
	 *
	 * @example For a keyed collection:
	 * collect({ a: 1, b: 2, c: 3 }).values()
	 * // → Collection [1, 2, 3]
	 *
	 * @example At the end of a chain, it gives a plain list:
	 * collect([1, 2, 3, 4, 5])
	 *     .filter(n => n > 2)
	 *     .values()
	 * // → Collection [3, 4, 5]
	 *
	 * @see {@link keys} - get the keys
	 * @see {@link all} - get the underlying array or object
	 *
	 * @category Finding
	 * @group Keys and values
	 */
	values(): Collection<T>;
	/**
	 * Passes each item and its key to the callback and collects the results in a
	 * new collection. The keys stay the same.
	 *
	 * @param callback - Function to transform each item. Receives value and key.
	 * @returns New collection with transformed items
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 * // → Collection [2, 4, 6]
	 *
	 * @example Reading one property of each item:
	 * collect([
	 *   { name: 'Taylor' },
	 *   { name: 'Abigail' },
	 * ])
	 *   .map(u => u.name)
	 * // → ['Taylor', 'Abigail']
	 *
	 * @see {@link pluck} - read one property by its key
	 * @see {@link mapWithKeys} - transform the items and change the keys
	 * @see {@link flatMap} - map and flatten the results
	 * @see {@link transform} - change the collection in place
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	map<U>(callback: (value: T, key: CollectionKey<CK>) => U): Collection<U, CK>;
	/**
	 * Builds a keyed collection from a callback that returns a `[key, value]` pair
	 * for each item.
	 *
	 * @param callback - Function returning [key, value] tuple
	 * @returns New associative collection
	 *
	 * @example
	 * collect([
	 *     { name: 'John', department: 'Sales' },
	 *     { name: 'Jane', department: 'Marketing' }
	 * ]).mapWithKeys(emp => [emp.name, emp.department])
	 *   .all()
	 * // → { John: 'Sales', Jane: 'Marketing' }
	 *
	 * @see {@link map} - transform the values and keep the keys
	 * @see {@link keyBy} - key the items by a property without changing them
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	mapWithKeys<U>(callback: (value: T, key: string) => [string, U]): Collection<U, 'assoc'>;
	/**
	 * Groups values by key, from a callback that returns a `[key, value]` pair for
	 * each item. Each group is a plain array.
	 *
	 * @param callback - Function returning a [groupKey, value] tuple for each item
	 * @returns Collection of arrays grouped by the returned keys
	 *
	 * @example
	 * collect([
	 *   { name: 'John', department: 'Sales' },
	 *   { name: 'Jane', department: 'Sales' },
	 *   { name: 'Bob', department: 'Marketing' },
	 * ])
	 *   .mapToDictionary(emp => [emp.department, emp.name])
	 *   .all()
	 * // → { Sales: ['John', 'Jane'], Marketing: ['Bob'] }
	 *
	 * @see {@link mapToGroups} - get each group as a collection
	 * @see {@link groupBy} - group the items without changing them
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	mapToDictionary<U>(callback: (value: T, key: string) => [string, U]): Collection<U[], 'assoc'>;
	/**
	 * Groups values by key, from a callback that returns a `[key, value]` pair for
	 * each item. Each group is a collection.
	 *
	 * @param callback - Function returning a [groupKey, value] tuple for each item
	 * @returns Collection of Collections grouped by the returned keys
	 *
	 * @example
	 * collect([
	 *   { name: 'John', department: 'Sales' },
	 *   { name: 'Jane', department: 'Sales' },
	 *   { name: 'Bob', department: 'Marketing' },
	 * ])
	 *   .mapToGroups(emp => [emp.department, emp.name])
	 * // → { Sales: Collection ['John', 'Jane'], Marketing: Collection ['Bob'] }
	 *
	 * @see {@link mapToDictionary} - get each group as a plain array
	 * @see {@link groupBy} - group the items without changing them
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	mapToGroups<K extends string, V>(callback: (value: T, key: string) => [K, V]): Collection<Collection<V>, 'assoc'>;
	/**
	 * Creates an instance of the class for each item, passing the item and its key
	 * to the constructor.
	 *
	 * @param classConstructor - Class to instantiate for each item
	 * @returns New collection of class instances
	 *
	 * @example
	 * class Currency {
	 *     constructor(public amount: number) {}
	 *     format() { return `$${this.amount.toFixed(2)}`; }
	 * }
	 * collect([100, 250, 50])
	 *     .mapInto(Currency)
	 *     .map(c => c.format())
	 *     .all()
	 * // → ['$100.00', '$250.00', '$50.00']
	 *
	 * @see {@link map} - transform the items with any callback
	 * @see {@link pipeInto} - pass the whole collection to a constructor
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	mapInto<U>(classType: new (value: T, key: CollectionKey<CK>) => U): Collection<U, CK>;
	/**
	 * Spreads each nested array into the callback as separate arguments and
	 * collects the results. The key comes last.
	 *
	 * @param callback - Function that receives spread arguments
	 * @returns New collection with callback results
	 *
	 * @example
	 * collect([[1, 2], [3, 4], [5, 6]])
	 *     .mapSpread((a, b) => a + b)
	 *     .all()
	 * // → [3, 7, 11]
	 *
	 * @example The key follows the spread values:
	 * collect([['Taylor', 'Laravel'], ['Caleb', 'Livewire']])
	 *     .mapSpread((name, project, key) => `${key}: ${name} - ${project}`)
	 *     .all()
	 * // → ['0: Taylor - Laravel', '1: Caleb - Livewire']
	 *
	 * @see {@link eachSpread} - loop over the items without transforming them
	 * @see {@link flatMap} - map and flatten the results
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	mapSpread<U>(callback: (...args: (SpreadElement<T> | CollectionKey<CK>)[]) => U): Collection<U, CK>;
	/**
	 * Maps each item to an array, then flattens the results by one level.
	 *
	 * @param callback - Function returning an array for each item
	 * @returns New collection with mapped and flattened results
	 *
	 * @example
	 * collect([[1, 2], [3, 4]])
	 *     .flatMap(arr => arr.map(n => n * 2))
	 * // → Collection [2, 4, 6, 8]
	 *
	 * @see {@link map} - transform without flattening
	 * @see {@link flatten} - flatten without mapping
	 * @see {@link collapse} - flatten a list of arrays
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	flatMap<U>(callback: (value: T, key: CollectionKey<CK>) => U[]): Collection<U, CK>;
	/**
	 * Keeps the items that pass the callback. Without a callback, removes the
	 * falsy values: `false`, `null`, `undefined`, `0` and `''`.
	 *
	 * A list stays a list, numbered from 0. A keyed collection keeps its keys.
	 *
	 * @param callback - Function to test each item. Receives value and key. If omitted, removes falsy values.
	 * @returns New collection containing only items that passed the test
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .filter(n => n > 2)
	 * // → [3, 4]
	 *
	 * @example Without a callback, the falsy values go:
	 * collect([0, 1, '', 'hello', null])
	 *     .filter()
	 * // → [1, 'hello']
	 *
	 * @see {@link reject} - remove the items that pass instead
	 * @see {@link where} - filter by a key and value instead of a callback
	 *
	 * @category Filtering
	 * @group By callback
	 */
	filter<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): Collection<S, CK>;
	filter(callback?: (value: T, key: CollectionKey<CK>) => boolean): Collection<T, CK>;
	/**
	 * Removes the items that pass the callback. It is the inverse of `filter`.
	 *
	 * @param callback - Function to test each item, or a value to reject by loose equality
	 * @returns New collection with matching items removed
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .reject(n => n > 2)
	 * // → [1, 2]
	 *
	 * @example With a value instead of a callback, items loosely equal to it go:
	 * collect([1, null, 3])
	 *     .reject(null)
	 * // → [1, 3]
	 *
	 * @see {@link filter} - keep the items that pass instead
	 * @see {@link whereNotIn} - remove the items whose value is in a list
	 *
	 * @category Filtering
	 * @group By callback
	 */
	reject<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): Collection<Exclude<T, S>, CK>;
	reject(callback: T | ((value: T, key: CollectionKey<CK>) => boolean)): Collection<T, CK>;
	/**
	 * Merges a list of arrays or collections into one flat list, one level deep.
	 *
	 * @returns New collection with all nested arrays merged into one
	 *
	 * @example
	 * collect([[1, 2], [3, 4], [5]])
	 *     .collapse()
	 * // → [1, 2, 3, 4, 5]
	 *
	 * @example Nested collections merge the same way:
	 * collect([collect([1, 2]), collect([3, 4])])
	 *     .collapse()
	 * // → [1, 2, 3, 4]
	 *
	 * @see {@link flatten} - flatten to any depth
	 * @see {@link flatMap} - map, then collapse
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	collapse(): Collection<Collapse<T>>;
	/**
	 * Merges nested objects into one keyed collection, one level deep. The inner
	 * keys are kept, and a later key overwrites an earlier one.
	 *
	 * @returns Flattened collection with preserved keys
	 *
	 * @example
	 * collect({
	 *   a: { x: 1 },
	 *   b: { y: 2 },
	 * })
	 *   .collapseWithKeys()
	 *   .all()
	 * // → { x: 1, y: 2 }
	 *
	 * @see {@link collapse} - merge without keeping the keys
	 * @see {@link flatten} - flatten nested structures
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	collapseWithKeys(): Collection<unknown>;
	/**
	 * Flattens nested arrays into a single list. Pass a depth to stop after that
	 * many levels.
	 *
	 * @param depth - Maximum depth to flatten (default: infinite)
	 * @returns New collection with nested arrays flattened
	 *
	 * @example Without a depth, every level goes:
	 * collect([[1, [2, [3]]], [4]])
	 *     .flatten()
	 * // → [1, 2, 3, 4]
	 *
	 * @example With a depth of 1, one level goes:
	 * collect([[1, [2]], [3]])
	 *     .flatten(1)
	 * // → [1, [2], 3]
	 *
	 * @see {@link collapse} - flatten by exactly one level
	 * @see {@link dot} - flatten to dot-path keys
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	flatten(): Collection<FlattenDepth<T, 20>>;
	flatten(depth: 1): Collection<Collapse<T>>;
	flatten(depth: 2): Collection<Collapse<Collapse<T>>>;
	flatten(depth: 3): Collection<Collapse<Collapse<Collapse<T>>>>;
	flatten(depth: 4): Collection<Collapse<Collapse<Collapse<Collapse<T>>>>>;
	flatten(depth: 5): Collection<Collapse<Collapse<Collapse<Collapse<Collapse<T>>>>>>;
	flatten(depth: number): Collection<unknown>;
	/**
	 * Swaps keys and values. The values become keys, so they are converted to
	 * strings.
	 *
	 * @returns New collection with keys and values swapped
	 *
	 * @example
	 * collect({ name: 'taylor', framework: 'laravel' })
	 *     .flip()
	 * // → { taylor: 'name', laravel: 'framework' }
	 *
	 * @example For a list, the indexes become the values:
	 * collect(['a', 'b', 'c'])
	 *     .flip()
	 * // → { a: '0', b: '1', c: '2' }
	 *
	 * @see {@link keys} - get only the keys
	 * @see {@link values} - get only the values
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	flip(): Collection<string, 'assoc'>;
	/**
	 * Splits the collection into chunks of the given size. The last chunk holds
	 * what is left.
	 *
	 * @param size - Maximum number of items per chunk
	 * @param preserveKeys - Keep original keys in chunks
	 * @returns Collection of Collections
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .chunk(2)
	 * // → [
	 * //   Collection [1, 2],
	 * //   Collection [3, 4],
	 * //   Collection [5],
	 * // ]
	 *
	 * @see {@link split} - split into a set number of groups
	 * @see {@link sliding} - make overlapping windows
	 * @see {@link groupBy} - group by a key or callback
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	chunk(size: number, preserveKeys?: boolean): Collection<Collection<T>>;
	/**
	 * Splits the collection into chunks of adjacent items that share a value for a
	 * key or callback. Unlike `groupBy`, equal values that are not next to each
	 * other land in separate chunks.
	 *
	 * @example By the value itself:
	 * collect([1, 1, 2, 2, 1])
	 *     .chunkBy(value => value)
	 *     .toArray()
	 * // → [[1, 1], [2, 2], [1]]
	 *
	 * @example By a key:
	 * collect([
	 *     { name: 'Desk', parent: 'office' },
	 *     { name: 'Chair', parent: 'office' },
	 *     { name: 'Lamp', parent: 'home' },
	 * ]).chunkBy('parent')
	 *     .map(chunk => chunk.pluck('name').all())
	 *     .all()
	 * // → [['Desk', 'Chair'], ['Lamp']]
	 *
	 * @see {@link chunkWhile} - chunk on a custom condition
	 * @see {@link groupBy} - group all equal values, adjacent or not
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	chunkBy(keyOrCallback: ValueRetriever<T, unknown>, preserveKeys?: boolean): Collection<Collection<T>>;
	/**
	 * Splits the collection into chunks, starting a new chunk whenever the callback
	 * returns false. The callback receives the item, its key and the current chunk.
	 *
	 * @param callback - Function that returns true to continue the current chunk
	 * @returns Collection of collections
	 *
	 * @example Consecutive numbers:
	 * collect([1, 2, 3, 5, 6, 10])
	 *     .chunkWhile((value, key, chunk) =>
	 *         chunk.last() === value - 1
	 *     )
	 *     .toArray()
	 * // → [[1, 2, 3], [5, 6], [10]]
	 *
	 * @example Words by their first letter:
	 * collect(['apple', 'apricot', 'banana', 'berry'])
	 *     .chunkWhile((value, key, chunk) =>
	 *         chunk.first()?.[0] === value[0]
	 *     )
	 *     .toArray()
	 * // → [['apple', 'apricot'], ['banana', 'berry']]
	 *
	 * @see {@link chunk} - split into chunks of a fixed size
	 * @see {@link groupBy} - group by a key or callback
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	chunkWhile(callback: (value: T, key: string, chunk: Collection<T>) => boolean): Collection<Collection<T>>;
	/**
	 * Splits the collection into the given number of groups. Extra items go to the
	 * first groups, so the sizes differ by at most one.
	 *
	 * @param numberOfGroups - Number of groups to create
	 * @returns Collection of collections
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .split(3)
	 *     .toArray()
	 * // → [[1, 2], [3, 4], [5]]
	 *
	 * @example When the count divides evenly:
	 * collect([1, 2, 3, 4, 5, 6])
	 *     .split(3)
	 *     .toArray()
	 * // → [[1, 2], [3, 4], [5, 6]]
	 *
	 * @see {@link splitIn} - fill each group before starting the next
	 * @see {@link chunk} - split into chunks of a fixed size
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	split(numberOfGroups: number): Collection<Collection<T>>;
	/**
	 * Splits the collection into the given number of groups. Every group but the
	 * last is filled completely, and the last one takes what is left.
	 *
	 * @param numberOfGroups - Number of groups to create
	 * @returns Collection of collections
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
	 *     .splitIn(3)
	 *     .toArray()
	 * // → [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10]]
	 *
	 * @see {@link split} - spread the items evenly over the groups
	 * @see {@link chunk} - split into chunks of a fixed size
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	splitIn(numberOfGroups: number): Collection<Collection<T>>;
	/**
	 * Returns the items from the given offset onward. Pass a length as the second
	 * argument to limit how many.
	 *
	 * @param offset - The starting index (0-based)
	 * @param length - Optional maximum number of items to include
	 * @returns New collection containing the slice
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5]).slice(2)
	 * // → Collection [3, 4, 5]
	 *
	 * @example With a length:
	 * collect([1, 2, 3, 4, 5]).slice(1, 2)
	 * // → Collection [2, 3]
	 *
	 * @example A negative offset counts from the end:
	 * collect([1, 2, 3, 4, 5]).slice(-2)
	 * // → Collection [4, 5]
	 *
	 * @see {@link take} - take items from the start or the end
	 * @see {@link skip} - skip items at the start
	 * @see {@link forPage} - get one page of items
	 *
	 * @category Finding
	 * @group By position
	 */
	slice(offset: number, length?: number): Collection<T>;
	/**
	 * Reverses the order of the items. The result is a list, as with `sort`.
	 *
	 * @returns New collection with items in reverse order
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .reverse()
	 * // → [5, 4, 3, 2, 1]
	 *
	 * @see {@link sort} - sort the items
	 * @see {@link sortDesc} - sort in descending order
	 * @see {@link shuffle} - put the items in random order
	 *
	 * @category Sorting
	 * @group Reordering
	 */
	reverse(): Collection<T>;
	/**
	 * Puts the items in random order. The shuffle is Fisher-Yates, so every order
	 * is equally likely. The result is a list, as with `sort`.
	 *
	 * @returns New collection with items in random order
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .shuffle()
	 * // → [3, 1, 4, 5, 2] (random order)
	 *
	 * @see {@link random} - pick one or more random items
	 * @see {@link sort} - sort the items
	 * @see {@link reverse} - reverse the order
	 *
	 * @category Sorting
	 * @group Reordering
	 */
	shuffle(): Collection<T>;
	/**
	 * Fills the collection with the given value until it reaches the given size,
	 * like PHP's `array_pad`.
	 *
	 * A negative size pads on the left. When the collection already has that many
	 * items or more, nothing is added.
	 *
	 * @param size - Target size (negative for left padding)
	 * @param value - Value to pad with
	 * @returns New padded collection
	 *
	 * @example On the right:
	 * collect([1, 2, 3])
	 *     .pad(5, 0)
	 *     .all()
	 * // → [1, 2, 3, 0, 0]
	 *
	 * @example On the left:
	 * collect([1, 2, 3])
	 *     .pad(-5, 0)
	 *     .all()
	 * // → [0, 0, 1, 2, 3]
	 *
	 * @example When the collection is already long enough:
	 * collect([1, 2, 3])
	 *     .pad(2, 0)
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link take} - take items from the start or the end
	 * @see {@link splice} - insert items at a position
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	pad(size: number, value: T): Collection<T>;
	/**
	 * Pairs each item with the items at the same index in the given arrays. The
	 * result is as long as the longest input.
	 *
	 * @param arrays - Arrays or collections to zip with
	 * @returns New collection of tuples, as long as the longest input
	 *
	 * @example
	 * collect(['a', 'b', 'c'])
	 *     .zip([1, 2, 3])
	 *     .all()
	 * // → [['a', 1], ['b', 2], ['c', 3]]
	 *
	 * @example With different lengths, the missing values are `undefined`:
	 * collect(['a', 'b'])
	 *     .zip([1, 2, 3])
	 *     .all()
	 * // → [['a', 1], ['b', 2], [undefined, 3]]
	 *
	 * @see {@link combine} - use one list as keys and another as values
	 *
	 * @category Combining
	 * @group Pairing
	 */
	zip<U>(...arrays: U[][]): Collection<Collection<T | U>>;
	/**
	 * Checks whether the collection holds a value, an item that passes a callback,
	 * or an item whose value at a key matches.
	 *
	 * The comparison is loose (`==`), as in Laravel. JavaScript's loose rules differ
	 * from PHP's: `0 == false`, `null == undefined` and `"" == 0` are all true.
	 *
	 * @param keyOrCallback - Value to find, property key, or callback function
	 * @param operator - Comparison operator when using key/value syntax
	 * @param value - Value to compare against when using key/operator/value syntax
	 * @returns `true` if item exists, `false` otherwise
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .contains(2)
	 * // → true
	 *
	 * @example With a callback:
	 * collect([
	 *   { name: 'Taylor', active: true },
	 *   { name: 'Abigail', active: false },
	 * ])
	 *   .contains(u => u.active)
	 * // → true
	 *
	 * @example With a key and a value:
	 * collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 * ])
	 *   .contains('role', 'admin')
	 * // → true
	 *
	 * @see {@link containsStrict} - compare with strict equality (`===`)
	 * @see {@link doesntContain} - check that a value is missing
	 *
	 * @category Filtering
	 * @group Testing for a value
	 */
	contains(
		keyOrCallback: T | string | ((value: T, key: string) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * Checks whether the collection holds a value, using strict equality (`===`).
	 *
	 * @param key - Key to check, or value if only one argument
	 * @param value - Value to check for
	 * @returns True if the item exists with strict equality
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .containsStrict(2)
	 * // → true
	 *
	 * @example A string does not match a number:
	 * collect([1, 2, 3])
	 *     .containsStrict('2')
	 * // → false (strict: 2 !== '2')
	 *
	 * @example With a key and a value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .containsStrict('id', 1)
	 * // → true
	 *
	 * @see {@link contains} - compare with loose equality
	 * @see {@link doesntContain} - check that a value is missing
	 *
	 * @category Checking
	 * @group Values
	 */
	containsStrict(keyOrValue: T | string | ((value: T, key: string) => boolean), value?: unknown): boolean;
	/**
	 * Checks that the collection does not hold a value. It is the inverse of
	 * `contains`.
	 *
	 * @param key - Key to check, or value/callback
	 * @param value - Value to check for
	 * @returns True if the item does NOT exist
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .doesntContain(4)
	 * // → true
	 *
	 * @example When the value is there:
	 * collect([1, 2, 3])
	 *     .doesntContain(2)
	 * // → false
	 *
	 * @example With a key and a value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .doesntContain('id', 3)
	 * // → true
	 *
	 * @see {@link contains} - check that a value is there
	 * @see {@link containsStrict} - check with strict equality
	 *
	 * @category Checking
	 * @group Values
	 */
	doesntContain(
		keyOrCallback: T | string | ((value: T, key: string) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * Checks that the collection does not hold a value, using strict equality
	 * (`===`).
	 *
	 * @param keyOrValue - Value to find or property key
	 * @param value - Value to compare when using key
	 * @returns True if item is not found
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .doesntContainStrict('1')
	 * // → true (strict comparison: '1' !== 1)
	 *
	 * @see {@link doesntContain} - compare with loose equality
	 * @see {@link containsStrict} - check that a value is there
	 *
	 * @category Checking
	 * @group Values
	 */
	doesntContainStrict(keyOrValue: T | string | ((value: T, key: string) => boolean), value?: T): boolean;
	/**
	 * Returns the values that are not in the given array or collection.
	 *
	 * @param values - Array or collection to compare against
	 * @returns New collection with values not in the given collection
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .diff([2, 4, 6])
	 *     .all()
	 * // → [1, 3, 5]
	 *
	 * @example With strings:
	 * collect(['a', 'b', 'c'])
	 *     .diff(['b', 'd'])
	 *     .all()
	 * // → ['a', 'c']
	 *
	 * @see {@link diffKeys} - compare by keys
	 * @see {@link diffAssoc} - compare by key and value
	 * @see {@link intersect} - get the values present in both
	 *
	 * @category Combining
	 * @group Differences
	 */
	diff(items: Arrayable<T>): Collection<T, CK>;
	/**
	 * Returns the values that are not in the given array or collection, compared
	 * with your callback. The callback returns 0 when two values are equal.
	 *
	 * @param items - Array or collection to compare against
	 * @param callback - Comparison function returning 0 for equal values
	 * @returns New collection with values not matching via the callback
	 *
	 * @example Ignoring case:
	 * collect(['Apple', 'Banana', 'Cherry'])
	 *     .diffUsing(['apple', 'cherry'], (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → ['Banana']
	 *
	 * @see {@link diff} - compare with the default equality
	 *
	 * @category Combining
	 * @group Differences
	 */
	diffUsing(items: Arrayable<T>, callback: (a: T, b: T) => number): Collection<T, CK>;
	/**
	 * Returns the items whose keys are not in the given object or collection.
	 *
	 * @param values - Object or collection to compare keys against
	 * @returns New collection with key/value pairs whose keys are not in the given collection
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .diffKeys({ a: 10, c: 30, d: 40 })
	 *     .all()
	 * // → { b: 2 }
	 *
	 * @see {@link diff} - compare by values
	 * @see {@link diffAssoc} - compare by key and value
	 *
	 * @category Combining
	 * @group Differences
	 */
	diffKeys(items: Record<string, unknown> | CollectionParam): Collection<T, CK>;
	/**
	 * Returns the items whose keys are not in the given object or collection,
	 * compared with your callback. The callback returns 0 when two keys are equal.
	 *
	 * @param items - Object or collection to compare keys against
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items whose keys don't match via the callback
	 *
	 * @example Ignoring the case of keys:
	 * collect({ Name: 'Alice', AGE: 30 })
	 *     .diffKeysUsing({ name: '', age: 0 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → {} (all keys match case-insensitively)
	 *
	 * @see {@link diffKeys} - compare keys with the default equality
	 *
	 * @category Combining
	 * @group Differences
	 */
	diffKeysUsing(
		items: Record<string, unknown> | CollectionParam,
		callback: (a: string, b: string) => number,
	): Collection<T, CK>;
	/**
	 * Returns the key and value pairs that are not in the given object or
	 * collection. An item stays when its key is missing there or holds a different
	 * value.
	 *
	 * @param values - Object or collection to compare against
	 * @returns New collection with key/value pairs not in the given collection
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .diffAssoc({ a: 1, b: 20, d: 4 })
	 *     .all()
	 * // → { b: 2, c: 3 }
	 *
	 * @see {@link diff} - compare by values only
	 * @see {@link diffKeys} - compare by keys only
	 *
	 * @category Combining
	 * @group Differences
	 */
	diffAssoc(items: Collectable<T>): Collection<T, CK>;
	/**
	 * Returns the key and value pairs that are not in the given object or
	 * collection, comparing keys with your callback. The callback returns 0 when two
	 * keys are equal.
	 *
	 * @param items - Object or collection to compare against
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items whose key/value pairs don't match
	 *
	 * @example Ignoring the case of keys:
	 * collect({ Name: 'Alice', Age: 30 })
	 *     .diffAssocUsing({ name: 'Alice', age: 25 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → { Age: 30 } (Name matches, Age differs in value)
	 *
	 * @see {@link diffAssoc} - compare keys with the default equality
	 * @see {@link diffUsing} - compare values with your own callback
	 *
	 * @category Combining
	 * @group Differences
	 */
	diffAssocUsing(items: Collectable<T>, callback: (a: string, b: string) => number): Collection<T, CK>;
	/**
	 * Keeps the values that are also in the given array or collection.
	 *
	 * @param values - Array or collection to intersect with
	 * @returns New collection with only values present in both
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .intersect([2, 4, 6])
	 *     .all()
	 * // → [2, 4]
	 *
	 * @example With strings:
	 * collect(['a', 'b', 'c'])
	 *     .intersect(['b', 'c', 'd'])
	 *     .all()
	 * // → ['b', 'c']
	 *
	 * @see {@link intersectByKeys} - intersect by keys
	 * @see {@link diff} - get the values that are not in the other collection
	 *
	 * @category Combining
	 * @group Intersections
	 */
	intersect(items: Arrayable<T>): Collection<T, CK>;
	/**
	 * Keeps the values that are also in the given array or collection, compared
	 * with your callback. The callback returns 0 when two values are equal.
	 *
	 * @param items - Array or collection to intersect with
	 * @param callback - Comparison function returning 0 for equal values
	 * @returns New collection containing only items that match via the callback
	 *
	 * @example Ignoring case:
	 * collect(['Apple', 'Banana', 'Cherry'])
	 *     .intersectUsing(['apple', 'cherry'], (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → ['Apple', 'Cherry']
	 *
	 * @see {@link intersect} - intersect with the default equality
	 *
	 * @category Combining
	 * @group Intersections
	 */
	intersectUsing(items: Arrayable<T>, callback: (a: T, b: T) => number): Collection<T, CK>;
	/**
	 * Keeps the key and value pairs that are also in the given object or
	 * collection. Unlike `intersect`, both the key and the value must match.
	 *
	 * @param items - Object or collection to intersect with
	 * @returns New collection containing items with matching key/value pairs
	 *
	 * @example Only pairs with the same key and value stay:
	 * collect({ name: 'Alice', age: 30, city: 'NYC' })
	 *     .intersectAssoc({ name: 'Alice', age: 25, city: 'NYC' })
	 *     .all()
	 * // → { name: 'Alice', city: 'NYC' }
	 *
	 * @see {@link intersect} - intersect by values only
	 * @see {@link intersectByKeys} - intersect by keys only
	 * @see {@link intersectAssocUsing} - compare keys with your own callback
	 *
	 * @category Combining
	 * @group Intersections
	 */
	intersectAssoc(items: Collectable<T>): Collection<T, CK>;
	/**
	 * Keeps the key and value pairs that are also in the given object or
	 * collection, comparing keys with your callback. The callback returns 0 when two
	 * keys are equal.
	 *
	 * @param items - Object or collection to intersect with
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items with matching key/value pairs via the callback
	 *
	 * @example Ignoring the case of keys:
	 * collect({ Name: 'Alice', AGE: 30 })
	 *     .intersectAssocUsing({ name: 'Alice', age: 30 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → { Name: 'Alice', AGE: 30 }
	 *
	 * @see {@link intersectAssoc} - compare keys with the default equality
	 *
	 * @category Combining
	 * @group Intersections
	 */
	intersectAssocUsing(items: Collectable<T>, callback: (a: string, b: string) => number): Collection<T, CK>;
	/**
	 * Keeps the items whose keys are also in the given object or collection.
	 *
	 * @param values - Object or collection to intersect keys with
	 * @returns New collection with only key/value pairs whose keys are in both
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .intersectByKeys({ a: 10, c: 30, d: 40 })
	 *     .all()
	 * // → { a: 1, c: 3 }
	 *
	 * @see {@link intersect} - intersect by values
	 * @see {@link diffKeys} - get the items whose keys are not in the other collection
	 *
	 * @category Combining
	 * @group Intersections
	 */
	intersectByKeys(items: Record<string, unknown> | CollectionParam): Collection<T, CK>;
	/**
	 * Returns the items whose value already appeared earlier in the collection, keyed
	 * by their position. Pass a key or callback to compare by a derived value.
	 *
	 * The comparison is loose, so `1` and `'1'` count as the same value.
	 *
	 * @param callback - Property key or callback to determine uniqueness
	 * @param strict - Use strict comparison (default: false)
	 * @returns Collection of duplicate items
	 *
	 * @example
	 * collect(['a', 'b', 'a', 'c', 'b'])
	 *     .duplicates()
	 *     .all()
	 * // → { '2': 'a', '4': 'b' }
	 *
	 * @example By a key:
	 * collect([
	 *   { email: 'alice@example.com', name: 'Alice' },
	 *   { email: 'bob@example.com', name: 'Bob' },
	 *   { email: 'alice@example.com', name: 'Alice 2' },
	 * ])
	 *   .duplicates('email')
	 *   .all()
	 * // → { '2': { email: 'alice@example.com', name: 'Alice 2' } }
	 *
	 * @see {@link duplicatesStrict} - compare with strict equality
	 * @see {@link unique} - get the unique items
	 *
	 * @category Filtering
	 * @group By uniqueness
	 */
	duplicates(callback?: ValueRetriever<T, unknown>, strict?: boolean): Collection<T>;
	/**
	 * Returns the items whose value already appeared earlier in the collection,
	 * compared with strict equality (`===`). Unlike `duplicates`, it tells `1` and
	 * `'1'` apart.
	 *
	 * @param callback - Optional key or callback to derive comparison value
	 * @returns Collection of duplicate items
	 *
	 * @example
	 * collect([1, 2, 2, '2', 3, 3])
	 *     .duplicatesStrict()
	 *     .all()
	 * // → [2, 3]
	 *
	 * @example With a key:
	 * collect([
	 *   { id: 1, email: 'a@test.com' },
	 *   { id: 2, email: 'b@test.com' },
	 *   { id: 3, email: 'a@test.com' },
	 * ])
	 *   .duplicatesStrict('email')
	 *   .all()
	 * // → [{ id: 3, email: 'a@test.com' }]
	 *
	 * @example With strict equality, `1` and `'1'` differ:
	 * collect([1, '1', 1])
	 *     .duplicatesStrict()
	 *     .all()
	 * // → [1]
	 *
	 * @example With loose equality, `duplicates` treats them as the same:
	 * collect([1, '1', 1])
	 *     .duplicates()
	 *     .all()
	 * // → ['1', 1]
	 *
	 * @see {@link duplicates} - compare with loose equality
	 * @see {@link unique} - remove the duplicates
	 *
	 * @category Filtering
	 * @group By uniqueness
	 */
	duplicatesStrict(callback?: ValueRetriever<T, unknown>): Collection<T>;
	/**
	 * Returns the median: the middle value once the values are sorted. With an even
	 * count, it is the average of the two middle values.
	 *
	 * Pass a key to take the median of that property. An empty collection gives
	 * `null`.
	 *
	 * @param key - Property key to extract values from (optional for numeric arrays)
	 * @returns The median value, or null if the collection is empty
	 *
	 * @example
	 * collect([1, 3, 3, 6, 7, 8, 9])
	 *     .median()
	 * // → 6
	 *
	 * @example With an even count, the two middle values are averaged:
	 * collect([1, 2, 3, 4])
	 *     .median()
	 * // → 2.5
	 *
	 * @example With a key:
	 * collect([
	 *   { score: 80 },
	 *   { score: 90 },
	 *   { score: 85 },
	 * ])
	 *   .median('score')
	 * // → 85
	 *
	 * @see {@link avg} - get the mean
	 * @see {@link mode} - get the most frequent value
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	median(key?: string): number | null;
	/**
	 * Returns the mode: the values that appear most often, as an array. When several
	 * values tie, all of them are in it.
	 *
	 * Pass a key to take the mode of that property. An empty collection gives
	 * `null`.
	 *
	 * @param key - Property key to extract values from (optional for numeric arrays)
	 * @returns Array of mode values, or null if the collection is empty
	 *
	 * @example
	 * collect([1, 2, 2, 3, 3, 3, 4])
	 *     .mode()
	 * // → [3]
	 *
	 * @example When values tie:
	 * collect([1, 1, 2, 2, 3])
	 *     .mode()
	 * // → [1, 2]
	 *
	 * @example With a key:
	 * collect([
	 *   { size: 'S' },
	 *   { size: 'M' },
	 *   { size: 'M' },
	 *   { size: 'L' },
	 * ])
	 *   .mode('size')
	 * // → ['M']
	 *
	 * @see {@link median} - get the middle value
	 * @see {@link avg} - get the mean
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	mode(key?: string): T[] | null;
	/**
	 * Counts how often each value appears. Pass a key or callback to count by a
	 * derived value instead.
	 *
	 * @example
	 * collect([1, 2, 2, 3])
	 *     .countBy()
	 * // → {'1': 1, '2': 2, '3': 1}
	 *
	 * @example By email domain:
	 * collect(['alice@gmail.com', 'bob@yahoo.com', 'carlos@gmail.com'])
	 *     .countBy(email => email.split('@')[1])
	 * // → {'gmail.com': 2, 'yahoo.com': 1}
	 *
	 * @see {@link groupBy} - group the items instead of counting them
	 * @see {@link count} - get the total number of items
	 *
	 * @category Grouping
	 * @group By key or callback
	 */
	countBy(countBy?: ValueRetriever<T, string>): Collection<number, 'assoc'>;
	/**
	 * Returns the sum of the items, or of a key or callback result. An empty
	 * collection gives 0.
	 *
	 * @param keyOrCallback - Property key or callback returning number to sum
	 * @returns Sum of values, or 0 if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .sum()
	 * // → 6
	 *
	 * @example Of a property:
	 * collect([
	 *   { id: 1, total: 100 },
	 *   { id: 2, total: 50 },
	 * ])
	 *   .sum('total')
	 * // → 150
	 *
	 * @see {@link avg} - get the average instead
	 * @see {@link min} - get the lowest value
	 * @see {@link max} - get the highest value
	 * @see {@link count} - count the items instead
	 *
	 * @category Aggregating
	 * @group Counting and summing
	 */
	sum(keyOrCallback?: ValueRetriever<T, number>): number;
	/**
	 * Returns the average of the items, or of a key or callback result. An empty
	 * collection gives `null`.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Average value, or null if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .avg()
	 * // → 2
	 *
	 * @example By a property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .avg('price')
	 * // → 150
	 *
	 * @see {@link sum} - get the total instead
	 * @see {@link min} - get the lowest value
	 * @see {@link max} - get the highest value
	 * @see {@link median} - get the median
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	avg(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * Returns the average of the items, or of a key or callback result. It is an
	 * alias of `avg`.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Average value, or null if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .average()
	 * // → 3
	 *
	 * @example With a key:
	 * collect([
	 *   { name: 'Chair', price: 100 },
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Lamp', price: 50 },
	 * ])
	 *   .average('price')
	 * // → 116.66666666666667
	 *
	 * @example With a callback:
	 * collect([
	 *   { quantity: 2, price: 10 },
	 *   { quantity: 3, price: 20 },
	 * ])
	 *   .average(item => item.quantity * item.price)
	 * // → 40 ((20 + 60) / 2)
	 *
	 * @see {@link avg} - write the shorter name
	 * @see {@link sum} - add up the values
	 * @see {@link median} - get the median
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	average(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * Returns the lowest value of the items, or of a key or callback result. An
	 * empty collection gives `null`.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Minimum value, or null if collection is empty
	 *
	 * @example
	 * collect([3, 1, 2])
	 *     .min()
	 * // → 1
	 *
	 * @example By a property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .min('price')
	 * // → 100
	 *
	 * @see {@link max} - get the highest value
	 * @see {@link avg} - get the average
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	min(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * Returns the highest value of the items, or of a key or callback result. An
	 * empty collection gives `null`.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Maximum value, or null if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .max()
	 * // → 3
	 *
	 * @example By a property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .max('price')
	 * // → 200
	 *
	 * @see {@link min} - get the lowest value
	 * @see {@link avg} - get the average
	 *
	 * @category Aggregating
	 * @group Averages and extremes
	 */
	max(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * Returns the percentage of items that pass the callback, rounded to two
	 * decimals. Pass a precision to round differently. An empty collection gives
	 * `null`.
	 *
	 * @param callback - Function to test each item
	 * @param precision - Decimal places (default: 2)
	 * @returns Percentage of items passing the test, or null if empty
	 *
	 * @example
	 * collect([1, 1, 2, 2, 2, 3])
	 *     .percentage(value => value === 1)
	 * // → 33.33
	 *
	 * @example With a property check:
	 * collect([
	 *   { product: 'Desk', active: true },
	 *   { product: 'Chair', active: true },
	 *   { product: 'Lamp', active: false },
	 * ])
	 *   .percentage(item => item.active)
	 * // → 66.67
	 *
	 * @example With a precision of 0:
	 * collect([1, 2, 3, 4, 5])
	 *     .percentage(n => n > 3, 0)
	 * // → 40
	 *
	 * @see {@link count} - count the items
	 * @see {@link filter} - keep the matching items
	 *
	 * @category Aggregating
	 * @group Counting and summing
	 */
	percentage(callback: (value: T, key: CollectionKey<CK>) => boolean, precision?: number): number | null;
	/**
	 * Merges the given items into the collection. For a keyed collection, a key
	 * that exists in both takes the given value. For a list, the items are appended.
	 *
	 * @param items - Array or collection to merge into this collection
	 * @returns New collection with merged items
	 *
	 * @example Two keyed collections:
	 * collect({ name: 'Alice', age: 25 })
	 *     .merge({ age: 30, city: 'NYC' })
	 * // → { name: 'Alice', age: 30, city: 'NYC' }
	 *
	 * @example Two lists:
	 * collect([1, 2])
	 *     .merge([3, 4])
	 * // → [1, 2, 3, 4]
	 *
	 * @see {@link union} - keep the original value when a key exists in both
	 * @see {@link mergeRecursive} - merge nested objects at every depth
	 * @see {@link concat} - append the values and ignore the keys
	 *
	 * @category Combining
	 * @group Merging
	 */
	merge(items: Collectable<T>): Collection<T, CK>;
	/**
	 * Merges the given object or collection into this one at every depth. When both
	 * sides hold an object at a key, the two objects merge. Otherwise the given
	 * value wins.
	 *
	 * This differs from Laravel, which collects two clashing values into an array.
	 *
	 * @param items - Object or collection to merge recursively
	 * @returns New collection with deeply merged values
	 *
	 * @example Nested settings merge level by level:
	 * collect({ user: { name: 'Alice', settings: { theme: 'dark' } } })
	 *     .mergeRecursive({ user: { settings: { language: 'en' } } })
	 *     .all()
	 * // → { user: { name: 'Alice', settings: { theme: 'dark', language: 'en' } } }
	 *
	 * @example Keys from both nested objects stay:
	 * collect({ a: { b: 1 } })
	 *     .mergeRecursive({ a: { c: 2 } })
	 *     .all()
	 * // → { a: { b: 1, c: 2 } }
	 *
	 * @see {@link merge} - merge one level deep, replacing nested objects
	 * @see {@link replaceRecursive} - replace nested values instead of merging them
	 *
	 * @category Combining
	 * @group Merging
	 */
	mergeRecursive(items: Record<string, unknown> | CollectionParam): Collection<unknown, CK>;
	/**
	 * Adds the given items whose keys are not in the collection yet. When a key
	 * exists in both, the original value stays.
	 *
	 * @param values - Values to union with
	 * @returns New collection with merged values
	 *
	 * @example
	 * collect({ a: 1, b: 2 })
	 *     .union({ b: 3, c: 4 })
	 *     .all()
	 * // → { a: 1, b: 2, c: 4 }
	 *
	 * @see {@link merge} - let the given values overwrite existing keys
	 * @see {@link combine} - use the values as keys
	 *
	 * @category Combining
	 * @group Merging
	 */
	union(items: Collectable<T>): Collection<T, CK>;
	/**
	 * Uses the collection's values as keys and the given array or collection as
	 * their values. Keys without a matching value get `undefined`.
	 *
	 * @param values - Values to combine with
	 * @returns New associative collection
	 *
	 * @example
	 * collect(['name', 'age'])
	 *     .combine(['Taylor', 25])
	 *     .all()
	 * // → { name: 'Taylor', age: 25 }
	 *
	 * @example With more keys than values, the rest are `undefined`:
	 * collect(['a', 'b', 'c'])
	 *     .combine([1, 2])
	 *     .all()
	 * // → { a: 1, b: 2, c: undefined }
	 *
	 * @see {@link zip} - pair the items of several lists by index
	 * @see {@link mapWithKeys} - build key and value pairs with a callback
	 *
	 * @category Combining
	 * @group Pairing
	 */
	combine<U>(values: Arrayable<U>): Collection<U, 'assoc'>;
	/**
	 * Returns every combination of the collection's values with the values of the
	 * given arrays or collections, the Cartesian product.
	 *
	 * @param lists - Arrays or collections to cross join with
	 * @returns Collection of arrays representing all combinations
	 *
	 * @example With one list:
	 * collect(['S', 'M', 'L'])
	 *     .crossJoin(['red', 'blue'])
	 *     .all()
	 * // → [
	 * //   ['S', 'red'], ['S', 'blue'],
	 * //   ['M', 'red'], ['M', 'blue'],
	 * //   ['L', 'red'], ['L', 'blue']
	 * // ]
	 *
	 * @example With two lists:
	 * collect([1, 2])
	 *     .crossJoin(['a', 'b'], [true, false])
	 *     .all()
	 * // → [[1, 'a', true], [1, 'a', false], [1, 'b', true], ...]
	 *
	 * @see {@link zip} - pair by index instead of building every combination
	 *
	 * @category Combining
	 * @group Pairing
	 */
	crossJoin<U extends unknown[]>(...lists: { [K in keyof U]: Arrayable<U[K]> }): Collection<[T, ...U]>;
	/**
	 * Appends the values of the given array or collection to the end. Unlike
	 * `merge`, it ignores the keys of the given items.
	 *
	 * @param source - Array or collection to concatenate
	 * @returns New collection with values appended
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .concat([4, 5, 6])
	 * // → [1, 2, 3, 4, 5, 6]
	 *
	 * @example Calls chain:
	 * collect(['a'])
	 *     .concat(['b', 'c'])
	 *     .concat(['d'])
	 * // → ['a', 'b', 'c', 'd']
	 *
	 * @see {@link merge} - merge and respect the keys
	 * @see {@link push} - append items to this collection in place
	 *
	 * @category Combining
	 * @group Merging
	 */
	concat(source: Arrayable<T>): Collection<T>;
	/**
	 * Sets the value at a key. The collection changes in place.
	 *
	 * @param key - Key to set
	 * @param value - Value to set
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect({ name: 'Taylor' })
	 *     .put('age', 25)
	 *     .all()
	 * // → { name: 'Taylor', age: 25 }
	 *
	 * @example An existing key gets the new value:
	 * collect({ name: 'Taylor', age: 25 })
	 *     .put('age', 26)
	 *     .all()
	 * // → { name: 'Taylor', age: 26 }
	 *
	 * @see {@link push} - append to the end
	 * @see {@link prepend} - add to the start
	 * @see {@link get} - read the value at a key
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	put<V = T>(key: string | number, value: V): Collection<T | V, CK>;
	/**
	 * Removes the item at a key and returns it, or the default value when the key
	 * is missing. The collection changes in place.
	 *
	 * @param key - Key to pull
	 * @param defaultValue - Default value if key doesn't exist
	 * @returns The removed value, or default if not found
	 *
	 * @example
	 * const collection = collect({ name: 'Taylor', role: 'Developer' })
	 * collection.pull('role')
	 * // → 'Developer'
	 * collection.all()
	 * // → { name: 'Taylor' }
	 *
	 * @example With a default value:
	 * const collection = collect({ name: 'Taylor' })
	 * collection.pull('age', 25)
	 * // → 25
	 *
	 * @see {@link get} - read a key without removing it
	 * @see {@link forget} - remove a key without returning its value
	 * @see {@link pop} - remove the last item
	 *
	 * @category Finding
	 * @group By key
	 */
	pull(key: string | number): T | undefined;
	pull<D>(key: string | number, defaultValue: D | (() => D)): T | D;
	/**
	 * Appends one or more items to the end. The collection changes in place.
	 *
	 * @param values - Values to append
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .push(4)
	 *     .all()
	 * // → [1, 2, 3, 4]
	 *
	 * @example With several values:
	 * collect([1, 2])
	 *     .push(3, 4, 5)
	 *     .all()
	 * // → [1, 2, 3, 4, 5]
	 *
	 * @see {@link prepend} - add to the start
	 * @see {@link put} - set a value by key
	 * @see {@link pop} - remove from the end
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	push(...values: T[]): this;
	/**
	 * Adds an item to the start. Pass a key as the second argument to set it on a
	 * keyed collection. The collection changes in place.
	 *
	 * @param value - Value to prepend
	 * @param key - Optional key for the value (for associative collections)
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect([2, 3, 4])
	 *     .prepend(1)
	 *     .all()
	 * // → [1, 2, 3, 4]
	 *
	 * @example With a key:
	 * collect({ b: 2, c: 3 })
	 *     .prepend(1, 'a')
	 *     .all()
	 * // → { a: 1, b: 2, c: 3 }
	 *
	 * @see {@link push} - add to the end
	 * @see {@link shift} - remove from the start
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	prepend(value: T, key?: string | number): this;
	/**
	 * Adds one or more items to the start. The collection changes in place.
	 *
	 * @param values - Items to prepend
	 * @returns This collection (mutated)
	 *
	 * @example
	 * collect([3, 4, 5])
	 *     .unshift(1, 2)
	 *     .all()
	 * // → [1, 2, 3, 4, 5]
	 *
	 * @see {@link prepend} - add one item, with an optional key, to the start
	 * @see {@link push} - add to the end
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	unshift(...values: T[]): this;
	/**
	 * Removes the last item and returns it. Pass a count to remove that many, as a
	 * collection. An empty collection gives `null`. The collection changes in place.
	 *
	 * @param count - Optional number of items to pop
	 * @returns The removed item(s), or undefined if empty
	 *
	 * @example
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.pop()
	 * // → 5
	 * collection.all()
	 * // → [1, 2, 3, 4]
	 *
	 * @example With a count:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.pop(2)
	 * // → [4, 5]
	 * collection.all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link push} - add to the end
	 * @see {@link shift} - remove from the start
	 * @see {@link last} - read the last item without removing it
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	pop(): T | null;
	pop(count: 1): T | null;
	pop(count: number): Collection<T>;
	/**
	 * Removes the first item and returns it. Pass a count to remove that many, as a
	 * collection. An empty collection gives `null`. The collection changes in place.
	 *
	 * @param count - Optional number of items to shift
	 * @returns The removed item(s), or undefined if empty
	 *
	 * @example
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.shift()
	 * // → 1
	 * collection.all()
	 * // → [2, 3, 4, 5]
	 *
	 * @example With a count:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.shift(2)
	 * // → [1, 2]
	 * collection.all()
	 * // → [3, 4, 5]
	 *
	 * @see {@link prepend} - add to the start
	 * @see {@link pop} - remove from the end
	 * @see {@link first} - read the first item without removing it
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	shift(): T | null;
	shift(count: 1): T | null;
	shift(count: number): Collection<T>;
	/**
	 * Appends an item to the end. It works like `push` with one item, and
	 * the collection changes in place.
	 *
	 * @param item - Item to add
	 * @returns This collection (mutated)
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .add(4)
	 *     .all()
	 * // → [1, 2, 3, 4]
	 *
	 * @see {@link push} - add several items to the end
	 * @see {@link prepend} - add to the start
	 * @see {@link put} - set a value by key
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	add(item: T): this;
	/**
	 * Removes one key, or a list of keys. Unlike `except`, the collection changes
	 * in place.
	 *
	 * @param keys - Key or array of keys to remove
	 * @returns The collection (for chaining)
	 *
	 * @example One key:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .forget('b')
	 *     .all()
	 * // → { a: 1, c: 3 }
	 *
	 * @example Several keys:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .forget(['a', 'c'])
	 *     .all()
	 * // → { b: 2 }
	 *
	 * @see {@link except} - get a new collection without the keys
	 * @see {@link pull} - remove a key and return its value
	 * @see {@link only} - keep only the given keys
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	forget(keys: string | number | (string | number)[]): this;
	/**
	 * Returns a new collection without the given keys.
	 *
	 * @param keys - Keys to exclude from the result
	 * @returns New collection without the specified keys
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .except(['a', 'c'])
	 * // → Collection { b: 2 }
	 *
	 * @see {@link only} - keep only the given keys
	 * @see {@link filter} - filter with a callback
	 *
	 * @category Filtering
	 * @group By key
	 */
	except(keys: (string | number)[] | Collection<string | number> | null): Collection<T>;
	/**
	 * Returns a new collection with only the given keys.
	 *
	 * @param keys - Keys to include in the result
	 * @returns New collection with only the specified keys
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .only(['a', 'c'])
	 * // → Collection { a: 1, c: 3 }
	 *
	 * @see {@link except} - leave out the given keys
	 * @see {@link select} - pick properties from each item
	 *
	 * @category Filtering
	 * @group By key
	 */
	only(keys: (string | number)[] | Collection<string | number> | null): Collection<T>;
	/**
	 * Picks the given properties from each item, like an SQL `SELECT`.
	 *
	 * @param keys - Keys to select from each item
	 * @returns Collection of partial objects
	 *
	 * @example
	 * collect([
	 *   { id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' },
	 *   { id: 2, name: 'Bob', email: 'bob@example.com', role: 'user' },
	 * ])
	 *   .select(['name', 'email'])
	 *   .all()
	 * // → [
	 * //   { name: 'Alice', email: 'alice@example.com' },
	 * //   { name: 'Bob', email: 'bob@example.com' },
	 * // ]
	 *
	 * @see {@link only} - pick keys of the collection itself
	 * @see {@link pluck} - read one property of each item
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	select(keys: (string | number)[] | Collection<string | number, CollectionKind> | null): Collection<Partial<T>, CK>;
	/**
	 * Checks whether a key exists. With a list of keys, all of them must exist.
	 * Dot paths reach into nested items.
	 *
	 * @param keys - Key or array of keys to check
	 * @returns True if all keys exist
	 *
	 * @example One key:
	 * collect({ name: 'Taylor', age: 25 })
	 *     .has('name')
	 * // → true
	 *
	 * @example Several keys, all present:
	 * collect({ name: 'Taylor', age: 25 })
	 *     .has(['name', 'age'])
	 * // → true
	 *
	 * @example A missing key:
	 * collect({ name: 'Taylor' })
	 *     .has('age')
	 * // → false
	 *
	 * @example A dot path:
	 * collect({ user: { name: 'Taylor' } })
	 *     .has('user.name')
	 * // → true
	 *
	 * @see {@link hasAny} - check whether any of the keys exists
	 * @see {@link get} - read the value at a key
	 * @see {@link contains} - check whether a value exists
	 *
	 * @category Checking
	 * @group Keys
	 */
	has(key: string | number | (string | number)[]): boolean;
	/**
	 * Checks whether at least one of the given keys exists.
	 *
	 * @param keys - Array of keys to check
	 * @returns True if any key exists
	 *
	 * @example
	 * collect({ name: 'Taylor', age: 25 })
	 *     .hasAny(['name', 'email'])
	 * // → true (name exists)
	 *
	 * @example When none exist:
	 * collect({ name: 'Taylor' })
	 *     .hasAny(['age', 'email'])
	 * // → false
	 *
	 * @see {@link has} - check that all of the keys exist
	 * @see {@link contains} - check whether a value exists
	 *
	 * @category Checking
	 * @group Keys
	 */
	hasAny(key: string | number | (string | number)[]): boolean;
	/**
	 * Groups the items by a key or by the result of a callback. Each group is a
	 * collection, keyed by the group's name.
	 *
	 * @param groupBy - Property key or callback returning group key(s)
	 * @param preserveKeys - Keep original keys within groups
	 * @returns Collection of Collections, keyed by group
	 *
	 * @example By a property:
	 * collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 *   { name: 'James', role: 'editor' },
	 * ])
	 *   .groupBy('role')
	 * // → {
	 * //     admin: [{ name: 'Taylor', role: 'admin' }],
	 * //     editor: [
	 * //       { name: 'Abigail', role: 'editor' },
	 * //       { name: 'James', role: 'editor' },
	 * //     ],
	 * //   }
	 *
	 * @example By a callback:
	 * collect([
	 *   { id: 1, total: 150 },
	 *   { id: 2, total: 50 },
	 *   { id: 3, total: 200 },
	 * ])
	 *   .groupBy(o => o.total > 100 ? 'large' : 'small')
	 * // → {
	 * //     large: [{ id: 1, total: 150 }, { id: 3, total: 200 }],
	 * //     small: [{ id: 2, total: 50 }],
	 * //   }
	 *
	 * @see {@link keyBy} - keep only the last item per key
	 * @see {@link partition} - split into two groups by a condition
	 * @see {@link chunk} - split into groups of a fixed size
	 * @see {@link countBy} - count the items per group instead
	 *
	 * @category Grouping
	 * @group By key or callback
	 */
	groupBy(groupBy: ValueRetriever<T, string | string[]>, preserveKeys?: boolean): Collection<Collection<T>, 'assoc'>;
	/**
	 * Keys the items by a property or by the result of a callback.
	 *
	 * When several items share a key, the last one wins.
	 *
	 * @param keyBy - Property key or callback returning the new key
	 * @returns New collection keyed by the specified field
	 *
	 * @example
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .keyBy('id')
	 * // → {
	 * //     1: { id: 1, name: 'Taylor' },
	 * //     2: { id: 2, name: 'Abigail' },
	 * //   }
	 *
	 * @see {@link groupBy} - keep every item per key
	 * @see {@link mapWithKeys} - transform and key in one step
	 *
	 * @category Grouping
	 * @group By key or callback
	 */
	keyBy(keyBy: ValueRetriever<T, string>): Collection<T, 'assoc'>;
	/**
	 * Splits the collection in two: the items that pass the test and the items that
	 * fail it. Destructure the result into two collections.
	 *
	 * @param keyOrCallback - Callback function or key/operator/value syntax
	 * @param operator - Comparison operator when using key/value syntax
	 * @param value - Value to compare against
	 * @returns Tuple of [passing, failing] collections
	 *
	 * @example
	 * const [active, inactive] = collect([
	 *   { name: 'Taylor', active: true },
	 *   { name: 'Abigail', active: false },
	 *   { name: 'James', active: true },
	 * ]).partition(u => u.active)
	 * // active  → [{ name: 'Taylor', ... }, { name: 'James', ... }]
	 * // inactive → [{ name: 'Abigail', ... }]
	 *
	 * @example With a key and a value:
	 * const [admins, others] = collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 * ]).partition('role', 'admin')
	 * // admins → [{ name: 'Taylor', role: 'admin' }]
	 * // others → [{ name: 'Abigail', role: 'editor' }]
	 *
	 * @see {@link groupBy} - split into any number of groups
	 * @see {@link filter} - keep only the passing items
	 *
	 * @category Grouping
	 * @group By key or callback
	 */
	partition<S extends T>(
		callback: (value: T, key: string) => value is S,
	): [Collection<S, CK>, Collection<Exclude<T, S>, CK>];
	partition(
		keyOrCallback: string | ((value: T, key: string) => boolean),
		operator?: unknown,
		value?: unknown,
	): [Collection<T, CK>, Collection<T, CK>];
	/**
	 * Returns the key of the first item equal to the value, or that passes the
	 * callback. When nothing matches, the result is `false`.
	 *
	 * The comparison is loose. Pass `true` as the second argument to compare
	 * strictly.
	 *
	 * @param value - Value to search for, or predicate function
	 * @param strict - Use strict comparison
	 * @returns The key of the found item, or false
	 *
	 * @example
	 * collect([2, 4, 6, 8])
	 *     .search(4)
	 * // → 1
	 *
	 * @example When nothing matches:
	 * collect([2, 4, 6, 8])
	 *     .search(5)
	 * // → false
	 *
	 * @example With a callback:
	 * collect([
	 *   { name: 'Taylor', age: 25 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .search(user => user.name === 'Abigail')
	 * // → 1
	 *
	 * @see {@link contains} - check whether a value exists
	 * @see {@link firstWhere} - get the first matching item
	 *
	 * @category Finding
	 * @group Keys and values
	 */
	search(value: T | ((value: T, key: CollectionKey<CK>) => boolean), strict?: boolean): CollectionKey<CK> | false;
	/**
	 * Returns the item before the given value, or before the first item that
	 * passes the callback. The result is `null` when nothing matches or the match
	 * is the first item.
	 *
	 * @param value - Value to find or callback to match
	 * @param strict - Use strict comparison
	 * @returns The previous item, or null
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .before(3)
	 * // → 2
	 *
	 * @example With a callback:
	 * collect([
	 *   { id: 1, name: 'Alice' },
	 *   { id: 2, name: 'Bob' },
	 *   { id: 3, name: 'Carol' },
	 * ])
	 *   .before(item => item.name === 'Bob')
	 * // → { id: 1, name: 'Alice' }
	 *
	 * @example The first item has nothing before it:
	 * collect([1, 2, 3])
	 *     .before(1)
	 * // → null
	 *
	 * @see {@link after} - get the item after
	 * @see {@link search} - find an item's key
	 *
	 * @category Finding
	 * @group By position
	 */
	before(value: T | ((value: T, key: string) => boolean), strict?: boolean): T | null;
	/**
	 * Returns the item after the given value, or after the first item that passes
	 * the callback. The result is `null` when nothing matches or the match is the
	 * last item.
	 *
	 * @param value - Value to find or callback to match
	 * @param strict - Use strict comparison
	 * @returns The next item, or null
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .after(3)
	 * // → 4
	 *
	 * @example With a callback:
	 * collect([
	 *   { id: 1, name: 'Alice' },
	 *   { id: 2, name: 'Bob' },
	 *   { id: 3, name: 'Carol' },
	 * ])
	 *   .after(item => item.name === 'Bob')
	 * // → { id: 3, name: 'Carol' }
	 *
	 * @example The last item has nothing after it:
	 * collect([1, 2, 3])
	 *     .after(3)
	 * // → null
	 *
	 * @see {@link before} - get the item before
	 * @see {@link search} - find an item's key
	 *
	 * @category Finding
	 * @group By position
	 */
	after(value: T | ((value: T, key: string) => boolean), strict?: boolean): T | null;
	/**
	 * Sorts the items, in ascending order by default. Pass a compare function, as
	 * for `Array.prototype.sort`, to choose the order.
	 *
	 * The result is a list, also for a keyed collection. JavaScript orders
	 * integer-like object keys numerically, so an object could not hold the sorted
	 * order.
	 *
	 * @param callback - Optional comparison function
	 * @returns New sorted collection
	 *
	 * @example
	 * collect([3, 1, 4, 1, 5])
	 *     .sort()
	 *     .all()
	 * // → [1, 1, 3, 4, 5]
	 *
	 * @example With a compare function:
	 * collect(['banana', 'apple', 'cherry'])
	 *     .sort((a, b) => a.length - b.length)
	 *     .all()
	 * // → ['apple', 'banana', 'cherry']
	 *
	 * @example A compare function can reverse the order:
	 * collect([1, 2, 3])
	 *     .sort((a, b) => b - a)
	 *     .all()
	 * // → [3, 2, 1]
	 *
	 * @see {@link sortDesc} - sort in descending order
	 * @see {@link sortBy} - sort by a key or callback
	 * @see {@link sortKeys} - sort by the keys
	 *
	 * @category Sorting
	 * @group By value
	 */
	sort(callback?: ((a: T, b: T) => number) | number): Collection<T>;
	/**
	 * Sorts the items in descending order. The result is a list, as with `sort`.
	 *
	 * @returns New sorted collection (descending)
	 *
	 * @example
	 * collect([1, 3, 2, 5, 4])
	 *     .sortDesc()
	 *     .all()
	 * // → [5, 4, 3, 2, 1]
	 *
	 * @example With strings:
	 * collect(['apple', 'cherry', 'banana'])
	 *     .sortDesc()
	 *     .all()
	 * // → ['cherry', 'banana', 'apple']
	 *
	 * @see {@link sort} - sort in ascending order
	 * @see {@link sortByDesc} - sort by a key in descending order
	 *
	 * @category Sorting
	 * @group By value
	 */
	sortDesc(_options?: number): Collection<T>;
	/**
	 * Sorts the items by a key or by the result of a callback, in ascending order.
	 * Pass `true` as the third argument to sort in descending order. The result is
	 * a list, as with `sort`.
	 *
	 * @param callback - Property key or callback returning value to sort by
	 * @param _options - Unused, kept for Laravel API compatibility
	 * @param descending - Sort in descending order instead
	 * @returns New sorted collection
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', age: 32 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .sortBy('name')
	 * // → [
	 * //     { name: 'Abigail', age: 28 },
	 * //     { name: 'Taylor', age: 32 },
	 * //   ]
	 *
	 * @example With a callback:
	 * collect([
	 *   { name: 'Taylor', age: 32 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .sortBy(u => u.age)
	 * // → [
	 * //     { name: 'Abigail', age: 28 },
	 * //     { name: 'Taylor', age: 32 },
	 * //   ]
	 *
	 * @see {@link sortByDesc} - sort in descending order
	 * @see {@link sort} - sort with a compare function
	 * @see {@link sortKeys} - sort by the keys instead of the values
	 * @see {@link reverse} - reverse the order
	 *
	 * @category Sorting
	 * @group By value
	 */
	sortBy(callback: ValueRetriever<T, unknown>, _options?: number, descending?: boolean): Collection<T>;
	/**
	 * Sorts the items by a key or by the result of a callback, in descending order.
	 * It takes the same arguments as `sortBy`, and the result is a list.
	 *
	 * @param callback - Property key or callback returning value to sort by
	 * @param options - Unused, kept for Laravel API compatibility
	 * @returns New collection sorted in descending order
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', age: 32 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .sortByDesc('age')
	 * // → [
	 * //     { name: 'Taylor', age: 32 },
	 * //     { name: 'Abigail', age: 28 },
	 * //   ]
	 *
	 * @example With a callback:
	 * collect([
	 *   { name: 'Chair', price: 100 },
	 *   { name: 'Desk', price: 200 },
	 * ])
	 *   .sortByDesc(p => p.price)
	 * // → [
	 * //     { name: 'Desk', price: 200 },
	 * //     { name: 'Chair', price: 100 },
	 * //   ]
	 *
	 * @see {@link sortBy} - sort in ascending order
	 * @see {@link sortDesc} - sort plain values in descending order
	 *
	 * @category Sorting
	 * @group By value
	 */
	sortByDesc(callback: ValueRetriever<T, unknown>, options?: number): Collection<T>;
	/**
	 * Sorts a keyed collection by its keys, in ascending order.
	 *
	 * @returns New collection sorted by keys
	 *
	 * @example
	 * collect({ b: 2, a: 1, c: 3 })
	 *     .sortKeys()
	 *     .all()
	 * // → { a: 1, b: 2, c: 3 }
	 *
	 * @see {@link sortKeysDesc} - sort the keys in descending order
	 * @see {@link sort} - sort by the values
	 *
	 * @category Sorting
	 * @group By key
	 */
	sortKeys(_options?: number, descending?: boolean): Collection<T>;
	/**
	 * Sorts a keyed collection by its keys, in descending order.
	 *
	 * @returns New collection sorted by keys (descending)
	 *
	 * @example
	 * collect({ a: 1, c: 3, b: 2 })
	 *     .sortKeysDesc()
	 *     .all()
	 * // → { c: 3, b: 2, a: 1 }
	 *
	 * @see {@link sortKeys} - sort the keys in ascending order
	 * @see {@link sortDesc} - sort the values in descending order
	 *
	 * @category Sorting
	 * @group By key
	 */
	sortKeysDesc(options?: number): Collection<T>;
	/**
	 * Sorts a keyed collection by its keys with your compare function. The callback
	 * returns a negative number, zero or a positive number, as for
	 * `Array.prototype.sort`.
	 *
	 * @param callback - Comparison function for keys
	 * @returns New collection sorted by keys using the callback
	 *
	 * @example Numeric keys in numeric order:
	 * collect({ '10': 'ten', '2': 'two', '1': 'one' })
	 *     .sortKeysUsing((a, b) => a.localeCompare(b, undefined, { numeric: true }))
	 *     .all()
	 * // → { '1': 'one', '2': 'two', '10': 'ten' }
	 *
	 * @example Ignoring case:
	 * collect({ B: 2, a: 1, C: 3 })
	 *     .sortKeysUsing((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
	 *     .all()
	 * // → { a: 1, B: 2, C: 3 }
	 *
	 * @see {@link sortKeys} - sort the keys with the default comparison
	 * @see {@link sortKeysDesc} - sort the keys in descending order
	 *
	 * @category Sorting
	 * @group By key
	 */
	sortKeysUsing(callback: (a: string, b: string) => number): Collection<T>;
	/**
	 * Returns a new collection without the first n items.
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .skip(2)
	 * // → [3, 4, 5]
	 *
	 * @see {@link take} - take the first n items
	 * @see {@link slice} - skip and take in one call
	 * @see {@link skipUntil} - skip until a condition is met
	 * @see {@link skipWhile} - skip while a condition holds
	 *
	 * @category Filtering
	 * @group By position
	 */
	skip(count: number): Collection<T>;
	/**
	 * Skips items until one equals the value or passes the callback, then returns
	 * that item and the rest. When nothing matches, the result is empty.
	 *
	 * @param value - Value to match or callback returning true to stop skipping
	 * @returns New collection starting from the matched item
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .skipUntil(3)
	 *     .all()
	 * // → [3, 4]
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4])
	 *     .skipUntil(item => item >= 3)
	 *     .all()
	 * // → [3, 4]
	 *
	 * @see {@link skipWhile} - skip while a condition holds
	 * @see {@link takeUntil} - take items until a condition is met
	 * @see {@link skip} - skip a fixed number of items
	 *
	 * @category Filtering
	 * @group By position
	 */
	skipUntil(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * Skips items while they pass the callback, then returns the first item that
	 * fails and the rest.
	 *
	 * @param value - Value to match or callback returning true to continue skipping
	 * @returns New collection starting after skipped items
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .skipWhile(item => item < 3)
	 *     .all()
	 * // → [3, 4]
	 *
	 * @see {@link skipUntil} - skip until a condition is met
	 * @see {@link takeWhile} - take items while a condition holds
	 * @see {@link skip} - skip a fixed number of items
	 *
	 * @category Filtering
	 * @group By position
	 */
	skipWhile(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * Returns a new collection with the first n items. A negative number takes
	 * from the end.
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .take(3)
	 * // → [1, 2, 3]
	 *
	 * @example A negative number takes from the end:
	 * collect([1, 2, 3, 4, 5])
	 *     .take(-2)
	 * // → [4, 5]
	 *
	 * @see {@link skip} - skip the first n items
	 * @see {@link slice} - skip and take in one call
	 * @see {@link first} - get only the first item
	 * @see {@link takeUntil} - take items until a condition is met
	 * @see {@link takeWhile} - take items while a condition holds
	 *
	 * @category Filtering
	 * @group By position
	 */
	take(limit: number): Collection<T>;
	/**
	 * Returns the items before the first one that equals the value or passes the
	 * callback. When nothing matches, every item is returned.
	 *
	 * @param value - Value to match or callback returning true to stop taking
	 * @returns New collection of items before the match
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .takeUntil(3)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4])
	 *     .takeUntil(item => item >= 3)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @see {@link takeWhile} - take items while a condition holds
	 * @see {@link skipUntil} - skip items until a condition is met
	 * @see {@link take} - take a fixed number of items
	 *
	 * @category Filtering
	 * @group By position
	 */
	takeUntil(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * Returns items while they pass the callback, and stops at the first one that
	 * fails.
	 *
	 * @param value - Value to match or callback returning true to continue taking
	 * @returns New collection of items while condition was true
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .takeWhile(item => item < 3)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @see {@link takeUntil} - take items until a condition is met
	 * @see {@link skipWhile} - skip items while a condition holds
	 * @see {@link take} - take a fixed number of items
	 *
	 * @category Filtering
	 * @group By position
	 */
	takeWhile(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * Joins the items into a string. For plain values, pass the glue string. For
	 * objects, pass the key or a callback first and the glue second.
	 *
	 * @param value - Property key, callback, or glue string (for simple arrays)
	 * @param glue - String to join items with (when first arg is key/callback)
	 * @returns Joined string
	 *
	 * @example For plain values:
	 * collect([1, 2, 3, 4, 5])
	 *     .implode('-')
	 * // → '1-2-3-4-5'
	 *
	 * @example By a property:
	 * collect([
	 *   { name: 'Desk' },
	 *   { name: 'Chair' },
	 *   { name: 'Bookcase' },
	 * ])
	 *   .implode('name', ', ')
	 * // → 'Desk, Chair, Bookcase'
	 *
	 * @example With a callback:
	 * collect([
	 *   { name: 'Desk' },
	 *   { name: 'Chair' },
	 * ])
	 *   .implode(p => p.name.toUpperCase(), ', ')
	 * // → 'DESK, CHAIR'
	 *
	 * @see {@link join} - join with a different separator before the last item
	 * @see {@link toString} - get a comma-separated string
	 *
	 * @category Aggregating
	 * @group Joining into a string
	 */
	implode(value: string | ((value: T, key: CollectionKey<CK>) => unknown), glue?: string): string;
	/**
	 * Joins the values with a string. Pass a second string to put before the last
	 * value, for lists that end in "and" or "or".
	 *
	 * @param glue - String to join items with
	 * @param finalGlue - String to use before the last item (optional)
	 * @returns Joined string
	 *
	 * @example
	 * collect(['a', 'b', 'c'])
	 *     .join(', ')
	 * // → 'a, b, c'
	 *
	 * @example With a final glue:
	 * collect(['a', 'b', 'c'])
	 *     .join(', ', ', and ')
	 * // → 'a, b, and c'
	 *
	 * @example With an Oxford comma:
	 * collect(['Taylor', 'Abigail', 'Dayle'])
	 *     .join(', ', ', and ')
	 * // → 'Taylor, Abigail, and Dayle'
	 *
	 * @see {@link implode} - join by a property or callback
	 * @see {@link toString} - get a comma-separated string
	 *
	 * @category Aggregating
	 * @group Joining into a string
	 */
	join(glue: string, finalGlue?: string): string;
	/**
	 * Returns the collection as a string. A list joins its items with commas, and a
	 * keyed collection becomes JSON.
	 *
	 * @returns String representation
	 *
	 * @example For a list:
	 * collect([1, 2, 3])
	 *     .toString()
	 * // → '1,2,3'
	 *
	 * @example For a keyed collection:
	 * collect({ a: 1, b: 2 })
	 *     .toString()
	 * // → '{"a":1,"b":2}'
	 *
	 * @see {@link join} - join with your own separator
	 * @see {@link toJson} - serialize to JSON
	 *
	 * @category Finding
	 * @group As plain values
	 */
	toString(): string;
	/**
	 * Checks whether the collection holds exactly one item.
	 *
	 * @returns True if collection has exactly one item
	 *
	 * @example
	 * collect([1])
	 *     .containsOneItem()
	 * // → true
	 *
	 * @example With two items:
	 * collect([1, 2])
	 *     .containsOneItem()
	 * // → false
	 *
	 * @example When empty:
	 * collect([])
	 *     .containsOneItem()
	 * // → false
	 *
	 * @see {@link count} - get the number of items
	 * @see {@link isEmpty} - check whether the collection is empty
	 *
	 * @category Checking
	 * @group Size
	 */
	containsOneItem(callback?: (value: T, key: CollectionKey<CK>) => boolean): boolean;
	/**
	 * Checks whether more than one item matches. Without arguments, it checks
	 * whether the collection holds more than one item.
	 *
	 * @param keyOrCallback - Property key or callback to filter items
	 * @param operator - Comparison operator when using key/operator/value syntax
	 * @param value - Value to compare against
	 * @returns True if more than one item matches
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .hasMany()
	 * // → true
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4, 5])
	 *     .hasMany(n => n > 3)
	 * // → true (4 and 5)
	 *
	 * @example With a key and a value:
	 * collect([
	 *   { role: 'admin' },
	 *   { role: 'user' },
	 *   { role: 'user' },
	 * ])
	 *   .hasMany('role', 'user')
	 * // → true
	 *
	 * @see {@link hasSole} - check for exactly one match
	 * @see {@link count} - get the exact count
	 *
	 * @category Checking
	 * @group Size
	 */
	hasMany(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * Checks whether exactly one item matches. Without arguments, it checks
	 * whether the collection holds exactly one item.
	 *
	 * @param keyOrCallback - Property key or callback to filter items
	 * @param operator - Comparison operator when using key/operator/value syntax
	 * @param value - Value to compare against
	 * @returns True if exactly one item matches
	 *
	 * @example
	 * collect([1])
	 *     .hasSole()
	 * // → true
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4, 5])
	 *     .hasSole(n => n > 4)
	 * // → true (only 5)
	 *
	 * @example With a key and a value:
	 * collect([
	 *   { role: 'admin' },
	 *   { role: 'user' },
	 *   { role: 'user' },
	 * ])
	 *   .hasSole('role', 'admin')
	 * // → true
	 *
	 * @see {@link sole} - get the only item, throwing unless there is exactly one
	 * @see {@link hasMany} - check for more than one match
	 *
	 * @category Checking
	 * @group Size
	 */
	hasSole(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * Returns the only item that matches, or the only item without arguments. It
	 * throws `ItemNotFoundException` when nothing matches and
	 * `MultipleItemsFoundException` when more than one item does.
	 *
	 * @param callback - Optional predicate function
	 * @returns The sole matching item
	 * @throws ItemNotFoundException if no item found
	 * @throws MultipleItemsFoundException if more than one found
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .sole(n => n === 2)
	 * // → 2
	 *
	 * @example More than one match throws:
	 * collect([1, 2, 2, 3])
	 *     .sole(n => n === 2)
	 * // throws MultipleItemsFoundException
	 *
	 * @example With a key and a value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .sole('id', 1)
	 * // → { id: 1 }
	 *
	 * @see {@link first} - get the first item without checking for others
	 * @see {@link firstOrFail} - get the first item, throwing when there is none
	 *
	 * @category Finding
	 * @group First and last
	 */
	sole<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): S;
	sole(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): T;
	/**
	 * Returns the first item, or the first item that passes the callback. It throws
	 * `ItemNotFoundException` when there is none.
	 *
	 * @param callback - Optional predicate function
	 * @returns First (matching) item
	 * @throws ItemNotFoundException if no item found
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .firstOrFail()
	 * // → 1
	 *
	 * @example With a callback:
	 * collect([1, 2, 3])
	 *     .firstOrFail(n => n > 1)
	 * // → 2
	 *
	 * @example An empty collection throws:
	 * collect([])
	 *     .firstOrFail()
	 * // throws ItemNotFoundException
	 *
	 * @see {@link first} - get `undefined` instead of an error
	 * @see {@link sole} - require exactly one match
	 *
	 * @category Finding
	 * @group First and last
	 */
	firstOrFail<S extends T>(callback: (value: T, key: string) => value is S): S;
	firstOrFail(keyOrCallback?: string | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): T;
	/**
	 * Reads the value at a path from each item. Dot paths reach into nested items.
	 *
	 * @param path - Property path to extract (supports dot notation)
	 * @param key - Optional key path to use as keys in result
	 * @returns Collection of extracted values
	 *
	 * @example
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .pluck('name')
	 * // → ['Taylor', 'Abigail']
	 *
	 * @example With a second path, the result is keyed by it:
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .pluck('name', 'id')
	 * // → { 1: 'Taylor', 2: 'Abigail' }
	 *
	 * @see {@link map} - transform the items with a callback
	 * @see {@link value} - get the first item's value at a path
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	pluck<P extends Path<T>>(path: P): Collection<PathValue<T, P>, CK>;
	pluck<P extends Path<T>, K extends Path<T>>(path: P, key: K): Collection<PathValue<T, P>, 'assoc'>;
	/**
	 * Replaces each item with the result of the callback. Unlike `map`, the
	 * collection changes in place.
	 *
	 * @param callback - Function to transform each item
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * const collection = collect([1, 2, 3])
	 * collection.transform(n => n * 2)
	 * collection.all()
	 * // → [2, 4, 6]
	 *
	 * @example It returns the collection, so calls chain:
	 * collect({ price: 100, tax: 10 })
	 *     .transform((v, k) => k === 'price' ? v * 2 : v)
	 *     .sum()
	 * // → 210
	 *
	 * @example On a keyed collection, the keys stay:
	 * const collection = collect({ a: 1, b: 2 })
	 * collection.transform(v => v * 10)
	 * collection.all()
	 * // → { a: 10, b: 20 }
	 *
	 * @see {@link map} - get a new collection and leave this one as is
	 * @see {@link each} - loop over the items without transforming them
	 *
	 * @category Transforming
	 * @group Mapping
	 */
	transform(callback: (value: T, key: string) => T): this;
	/**
	 * Returns every nth item, starting with the first. Pass an offset to start
	 * later.
	 *
	 * @param step - Take every nth item
	 * @param offset - Starting offset
	 * @returns New collection with every nth item
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5, 6])
	 *     .nth(2)
	 *     .all()
	 * // → [1, 3, 5]
	 *
	 * @example With an offset:
	 * collect([1, 2, 3, 4, 5, 6])
	 *     .nth(2, 1)
	 *     .all()
	 * // → [2, 4, 6]
	 *
	 * @see {@link filter} - filter with a callback
	 * @see {@link take} - take the first n items
	 *
	 * @category Finding
	 * @group By position
	 */
	nth(step: number, offset?: number): Collection<T>;
	/**
	 * Returns a random item. Pass a count to get that many, as a collection. It
	 * throws when the collection is empty or holds fewer items than requested.
	 *
	 * @param count - Optional number of random items to return
	 * @returns Random item(s), or undefined if empty
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .random()
	 * // → 3 (random)
	 *
	 * @example With a count:
	 * collect([1, 2, 3, 4, 5])
	 *     .random(2)
	 * // → [2, 5] (random pair)
	 *
	 * @see {@link shuffle} - put every item in random order
	 * @see {@link first} - get the first item
	 *
	 * @category Finding
	 * @group By position
	 */
	random(number?: number | ((collection: Collection<T>) => number), preserveKeys?: boolean): T | Collection<T>;
	/**
	 * Returns overlapping windows of the given size, moving by `step` items each
	 * time. The defaults are a size of 2 and a step of 1.
	 *
	 * @param size - Window size (default: 2)
	 * @param step - Step between windows (default: 1)
	 * @returns Collection of collections representing windows
	 *
	 * @example With the defaults:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding()
	 *     .toArray()
	 * // → [[1, 2], [2, 3], [3, 4], [4, 5]]
	 *
	 * @example With a step of 2:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding(2, 2)
	 *     .toArray()
	 * // → [[1, 2], [3, 4]]
	 *
	 * @example With a size of 3:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding(3)
	 *     .toArray()
	 * // → [[1, 2, 3], [2, 3, 4], [3, 4, 5]]
	 *
	 * @see {@link chunk} - split into chunks without overlap
	 * @see {@link split} - split into a set number of groups
	 *
	 * @category Grouping
	 * @group Into chunks
	 */
	sliding(size?: number, step?: number): Collection<Collection<T>>;
	/**
	 * Repeats all items the given number of times.
	 *
	 * @param multiplier - Number of times to repeat
	 * @returns New collection with repeated items
	 *
	 * @example
	 * collect([1, 2])
	 *     .multiply(3)
	 *     .all()
	 * // → [1, 2, 1, 2, 1, 2]
	 *
	 * @see {@link pad} - pad to a set size
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	multiply(multiplier: number): Collection<T>;
	/**
	 * Overwrites items by key with the given values. Unlike `merge`, a given list
	 * replaces the items at the same indexes instead of being appended.
	 *
	 * @param items - Object or collection with replacement values
	 * @returns New collection with replaced values
	 *
	 * @example By index:
	 * collect(['a', 'b', 'c'])
	 *     .replace({ 1: 'B', 2: 'C' })
	 *     .all()
	 * // → ['a', 'B', 'C']
	 *
	 * @example By key:
	 * collect({ name: 'Alice', age: 30 })
	 *     .replace({ age: 31 })
	 *     .all()
	 * // → { name: 'Alice', age: 31 }
	 *
	 * @see {@link merge} - append instead of replacing by numeric key
	 * @see {@link replaceRecursive} - replace inside nested objects
	 *
	 * @category Combining
	 * @group Merging
	 */
	replace(items: Collectable<T>): Collection<T, CK>;
	/**
	 * Works like `replace`, and also replaces inside nested objects, at every depth.
	 *
	 * @param items - Object or collection with replacement values
	 * @returns New collection with recursively replaced values
	 *
	 * @example Only the nested `theme` changes:
	 * collect({
	 *     user: { name: 'Alice', settings: { theme: 'dark', lang: 'en' } }
	 * }).replaceRecursive({
	 *     user: { settings: { theme: 'light' } }
	 * }).all()
	 * // → { user: { name: 'Alice', settings: { theme: 'light', lang: 'en' } } }
	 *
	 * @see {@link replace} - replace one level deep
	 * @see {@link mergeRecursive} - merge nested objects instead
	 *
	 * @category Combining
	 * @group Merging
	 */
	replaceRecursive(items: Record<string, unknown> | CollectionParam): Collection<unknown, CK>;
	/**
	 * Removes the items from an index onward and returns them. Pass a count to
	 * remove fewer, and an array to insert in their place. The collection changes
	 * in place.
	 *
	 * @param start - Starting index
	 * @param deleteCount - Number of items to remove
	 * @param replacement - Items to insert
	 * @returns Collection of removed items
	 *
	 * @example From an index to the end:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * const chunk = collection.splice(2)
	 * // chunk      → [3, 4, 5]
	 * // collection → [1, 2]
	 *
	 * @example A set number of items:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * const chunk = collection.splice(2, 1)
	 * // chunk      → [3]
	 * // collection → [1, 2, 4, 5]
	 *
	 * @example With replacement items:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.splice(2, 1, [10, 11])
	 * collection.all()
	 * // → [1, 2, 10, 11, 4, 5]
	 *
	 * @see {@link slice} - read a slice without changing the collection
	 * @see {@link take} - take from the start or the end
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	splice(offset: number, length?: number, replacement?: T | T[]): Collection<T, CK>;
	/**
	 * Flattens nested objects into one level, with dot paths as keys. Useful for
	 * nested configuration or form data.
	 *
	 * @returns New collection with dot notation keys
	 *
	 * @example
	 * collect({
	 *     user: { name: 'John', address: { city: 'NYC' } }
	 * }).dot().all()
	 * // → { 'user.name': 'John', 'user.address.city': 'NYC' }
	 *
	 * @example For configuration:
	 * collect({
	 *     database: { host: 'localhost', port: 3306 },
	 *     cache: { driver: 'redis' }
	 * }).dot().all()
	 * // → {
	 * //     'database.host': 'localhost',
	 * //     'database.port': 3306,
	 * //     'cache.driver': 'redis'
	 * //   }
	 *
	 * @see {@link undot} - expand dot paths back into nested objects
	 * @see {@link flatten} - flatten nested arrays
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	dot(): Collection<unknown>;
	/**
	 * Expands dot-path keys into nested objects. It is the inverse of `dot`.
	 *
	 * @returns New collection with nested structure
	 *
	 * @example
	 * collect({
	 *     'user.name': 'John',
	 *     'user.address.city': 'NYC'
	 * }).undot().all()
	 * // → { user: { name: 'John', address: { city: 'NYC' } } }
	 *
	 * @example For form data, numeric segments become object keys:
	 * collect({
	 *     'items.0.name': 'Widget',
	 *     'items.0.price': 100,
	 *     'items.1.name': 'Gadget',
	 *     'items.1.price': 200
	 * }).undot().all()
	 * // → {
	 * //     items: {
	 * //       0: { name: 'Widget', price: 100 },
	 * //       1: { name: 'Gadget', price: 200 }
	 * //     }
	 * //   }
	 *
	 * @see {@link dot} - flatten to dot paths
	 *
	 * @category Transforming
	 * @group Reshaping
	 */
	undot(): Collection<unknown>;
	/**
	 * Removes duplicate values and keeps the first of each. Pass a key or callback
	 * to compare objects by that value.
	 *
	 * The comparison is loose. Pass `true` as the second argument, or use
	 * `uniqueStrict`, to compare strictly.
	 *
	 * @param keyOrCallback - Property key or callback to determine uniqueness
	 * @param strict - Use strict equality (`===`) instead of loose equality
	 * @returns New collection with duplicates removed
	 *
	 * @example
	 * collect([1, 1, 2, 2, 3])
	 *     .unique()
	 * // → Collection [1, 2, 3]
	 *
	 * @example By a property:
	 * collect([
	 *   { id: 1, email: 'taylor@example.com' },
	 *   { id: 2, email: 'abigail@example.com' },
	 *   { id: 3, email: 'taylor@example.com' },
	 * ])
	 *   .unique('email')
	 * // → [
	 * //     { id: 1, email: 'taylor@example.com' },
	 * //     { id: 2, email: 'abigail@example.com' },
	 * //   ]
	 *
	 * @see {@link uniqueStrict} - always compare with strict equality
	 * @see {@link duplicates} - get the duplicate items instead
	 *
	 * @category Filtering
	 * @group By uniqueness
	 */
	unique(keyOrCallback?: ValueRetriever<T, unknown>, strict?: boolean): Collection<T>;
	/**
	 * Removes duplicate values, compared with strict equality (`===`). It takes
	 * the same arguments as `unique`.
	 *
	 * @param keyOrCallback - Property key or callback to determine uniqueness
	 * @returns Collection with unique items (strict comparison)
	 *
	 * @example
	 * collect([1, '1', 2, '2', 3])
	 *     .uniqueStrict()
	 *     .all()
	 * // → [1, '1', 2, '2', 3]
	 *
	 * @example With loose equality, `unique` treats `1` and `'1'` as the same:
	 * collect([1, '1', 2, '2', 3])
	 *     .unique()
	 *     .all()
	 * // → [1, 2, 3] (loose comparison treats 1 and '1' as equal)
	 *
	 * @see {@link unique} - compare with loose equality
	 * @see {@link duplicatesStrict} - find duplicates with strict equality
	 *
	 * @category Filtering
	 * @group By uniqueness
	 */
	uniqueStrict(keyOrCallback?: ValueRetriever<T, unknown>): Collection<T>;
	/**
	 * Keeps the items whose value at a key matches. Dot paths reach into nested
	 * items.
	 *
	 * The comparison is loose, so the string `'100'` matches the number `100`. Use
	 * `whereStrict` to compare strictly. Pass an operator as the second argument to
	 * compare differently: `=`, `==`, `!=`, `<>`, `<`, `>`, `<=` or `>=`.
	 *
	 * @example
	 * collect([
	 *     { product: 'Desk', price: 200 },
	 *     { product: 'Chair', price: 100 },
	 *     { product: 'Bookcase', price: 150 },
	 * ]).where('price', 100)
	 * // → [{ product: 'Chair', price: 100 }]
	 *
	 * @example With an operator:
	 * collect([
	 *   { id: 1, total: 150 },
	 *   { id: 2, total: 50 },
	 *   { id: 3, total: 200 },
	 * ])
	 *   .where('total', '>', 100)
	 * // → [{ id: 1, total: 150 }, { id: 3, total: 200 }]
	 *
	 * @example A dot path reaches a nested property:
	 * collect([
	 *   { name: 'Taylor', address: { city: 'Amsterdam' } },
	 *   { name: 'Abigail', address: { city: 'London' } },
	 * ])
	 *   .where('address.city', 'Amsterdam')
	 * // → [{ name: 'Taylor', address: { city: 'Amsterdam' } }]
	 *
	 * @see {@link whereStrict} - compare with strict equality
	 * @see {@link whereIn} - match against a list of values
	 * @see {@link whereNotIn} - exclude the items whose value is in a list
	 * @see {@link whereBetween} - match values in a range
	 * @see {@link whereNull} - match `null` values
	 * @see {@link filter} - filter with a callback
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	where(key: string, operatorOrValue?: WhereOperator | unknown, value?: unknown): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key is strictly equal (`===`) to the given
	 * value. Unlike `where`, it tells `1` and `'1'` apart.
	 *
	 * @param key - Property key to check
	 * @param value - Value to match with strict equality
	 * @returns New collection with matching items
	 *
	 * @example
	 * collect([
	 *   { name: 'Jim', age: 27 },
	 *   { name: 'Anna', age: '27' },
	 *   { name: 'Mark', age: 27 },
	 * ])
	 *   .whereStrict('age', 27)
	 *   .pluck('name')
	 *   .all()
	 * // → ['Jim', 'Mark']
	 *
	 * @example It tells `null` and `undefined` apart:
	 * collect([
	 *   { id: 1, value: null },
	 *   { id: 2, value: undefined },
	 *   { id: 3, value: 0 },
	 * ])
	 *   .whereStrict('value', null)
	 *   .all()
	 * // → [{ id: 1, value: null }]
	 *
	 * @see {@link where} - compare with loose equality
	 * @see {@link whereIn} - match against a list of values
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereStrict(key: string, value: unknown): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key is in the given list. The comparison is
	 * loose. Pass `true` as the third argument to compare strictly.
	 *
	 * @param key - Property key to check
	 * @param values - Array of values to match against
	 * @param strict - Use strict equality (`===`)
	 * @returns New collection with matching items
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 *   { name: 'James', role: 'user' },
	 * ])
	 *   .whereIn('role', ['admin', 'editor'])
	 * // → [
	 * //     { name: 'Taylor', role: 'admin' },
	 * //     { name: 'Abigail', role: 'editor' },
	 * //   ]
	 *
	 * @see {@link whereNotIn} - exclude the items whose value is in a list
	 * @see {@link where} - match a single value
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereIn(key: string, values: unknown[], strict?: boolean): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key is in the given list, compared with
	 * strict equality (`===`).
	 *
	 * @param key - Property key to check
	 * @param values - Array of values to match
	 * @returns New collection with matching items
	 *
	 * @example
	 * collect([
	 *   { id: 1, value: '1' },
	 *   { id: 2, value: 1 },
	 * ])
	 *   .whereInStrict('value', [1])
	 *   .all()
	 * // → [{ id: 2, value: 1 }]
	 *
	 * @see {@link whereIn} - compare with loose equality
	 * @see {@link whereNotInStrict} - exclude the matches instead
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereInStrict(key: string, values: unknown[]): Collection<T, CK>;
	/**
	 * Removes the items whose value at a key is in the given list. The comparison
	 * is loose. Pass `true` as the third argument to compare strictly.
	 *
	 * @param key - Property key to check
	 * @param values - Array of values to exclude
	 * @param strict - Use strict equality (`===`)
	 * @returns New collection with non-matching items
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', status: 'active' },
	 *   { name: 'Abigail', status: 'banned' },
	 *   { name: 'James', status: 'active' },
	 * ])
	 *   .whereNotIn('status', ['banned', 'suspended'])
	 * // → [
	 * //     { name: 'Taylor', status: 'active' },
	 * //     { name: 'James', status: 'active' },
	 * //   ]
	 *
	 * @see {@link whereIn} - keep the items whose value is in a list
	 * @see {@link reject} - remove items with a callback
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereNotIn(key: string, values: unknown[], strict?: boolean): Collection<T, CK>;
	/**
	 * Removes the items whose value at a key is in the given list, compared with
	 * strict equality (`===`).
	 *
	 * @param key - Property key to check
	 * @param values - Array of values to exclude
	 * @returns New collection with non-matching items
	 *
	 * @example
	 * collect([
	 *   { id: 1, value: '1' },
	 *   { id: 2, value: 1 },
	 * ])
	 *   .whereNotInStrict('value', [1])
	 *   .all()
	 * // → [{ id: 1, value: '1' }]
	 *
	 * @see {@link whereNotIn} - compare with loose equality
	 * @see {@link whereInStrict} - keep the matches instead
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereNotInStrict(key: string, values: unknown[]): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key lies within `[min, max]`, both ends
	 * included.
	 *
	 * @param key - Property key to check
	 * @param values - Tuple of [min, max] values defining the range
	 * @returns New collection with items where the value is within the range
	 *
	 * @example
	 * collect([
	 *   { product: 'Desk', price: 200 },
	 *   { product: 'Chair', price: 80 },
	 *   { product: 'Bookcase', price: 150 },
	 *   { product: 'Pencil', price: 5 },
	 *   { product: 'Monitor', price: 300 },
	 * ])
	 *   .whereBetween('price', [100, 200])
	 *   .all()
	 * // → [
	 * //     { product: 'Desk', price: 200 },
	 * //     { product: 'Bookcase', price: 150 },
	 * //   ]
	 *
	 * @example By an age range:
	 * collect([
	 *   { name: 'Alice', age: 25 },
	 *   { name: 'Bob', age: 17 },
	 *   { name: 'Carol', age: 65 },
	 *   { name: 'Dave', age: 40 },
	 * ])
	 *   .whereBetween('age', [18, 64])
	 *   .pluck('name')
	 *   .all()
	 * // → ['Alice', 'Dave']
	 *
	 * @see {@link whereNotBetween} - exclude the items within a range
	 * @see {@link where} - filter by a key and value
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereBetween(key: string, values: [number, number]): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key lies outside `[min, max]`.
	 *
	 * @param key - Property key to check
	 * @param values - Tuple of [min, max] values defining the range to exclude
	 * @returns New collection with items where the value is outside the range
	 *
	 * @example
	 * collect([
	 *   { product: 'Desk', price: 200 },
	 *   { product: 'Chair', price: 80 },
	 *   { product: 'Bookcase', price: 150 },
	 *   { product: 'Pencil', price: 5 },
	 *   { product: 'Monitor', price: 300 },
	 * ])
	 *   .whereNotBetween('price', [100, 200])
	 *   .all()
	 * // → [
	 * //     { product: 'Chair', price: 80 },
	 * //     { product: 'Pencil', price: 5 },
	 * //     { product: 'Monitor', price: 300 },
	 * //   ]
	 *
	 * @example Ages outside working age:
	 * collect([
	 *   { name: 'Alice', age: 25 },
	 *   { name: 'Bob', age: 17 },
	 *   { name: 'Carol', age: 65 },
	 *   { name: 'Dave', age: 40 },
	 * ])
	 *   .whereNotBetween('age', [18, 64])
	 *   .pluck('name')
	 *   .all()
	 * // → ['Bob', 'Carol']
	 *
	 * @see {@link whereBetween} - keep the items within a range
	 * @see {@link where} - filter by a key and value
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereNotBetween(key: string, values: [number, number]): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key is `null` or `undefined`. Without a
	 * key, it checks the items themselves.
	 *
	 * @param key - Property key to check (if omitted, checks item itself)
	 * @returns New collection with null/undefined values
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', email: 'taylor@example.com' },
	 *   { name: 'James', email: null },
	 *   { name: 'Victoria', email: undefined },
	 * ])
	 *   .whereNull('email')
	 *   .all()
	 * // → [
	 * //     { name: 'James', email: null },
	 * //     { name: 'Victoria', email: undefined },
	 * //   ]
	 *
	 * @example Without a key:
	 * collect([1, null, 3, undefined, 5])
	 *     .whereNull()
	 *     .all()
	 * // → [null, undefined]
	 *
	 * @see {@link whereNotNull} - keep the items that are not `null`
	 * @see {@link where} - filter by a key and value
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereNull(key?: string): Collection<T, CK>;
	/**
	 * Keeps the items whose value at a key is neither `null` nor `undefined`.
	 * Without a key, it checks the items themselves.
	 *
	 * @param key - Property key to check (if omitted, checks item itself)
	 * @returns New collection with non-null values
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', email: 'taylor@example.com' },
	 *   { name: 'James', email: null },
	 *   { name: 'Victoria', email: undefined },
	 * ])
	 *   .whereNotNull('email')
	 *   .all()
	 * // → [{ name: 'Taylor', email: 'taylor@example.com' }]
	 *
	 * @example Without a key:
	 * collect([1, null, 3, undefined, 5])
	 *     .whereNotNull()
	 *     .all()
	 * // → [1, 3, 5]
	 *
	 * @see {@link whereNull} - keep the `null` items
	 * @see {@link filter} - filter with a callback
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereNotNull(key?: string): Collection<T, CK>;
	/**
	 * Keeps the items that are instances of the given class, subclasses included.
	 *
	 * @param type - Constructor class to check against
	 * @returns New collection containing only instances of the given type
	 *
	 * @example
	 * class User {}
	 * class Admin extends User {}
	 * collect([new User(), new Admin(), { name: 'plain' }])
	 *     .whereInstanceOf(User)
	 *     .count()
	 * // → 2 (User and Admin)
	 *
	 * @see {@link filter} - filter with a callback
	 *
	 * @category Filtering
	 * @group By key and value
	 */
	whereInstanceOf<U>(type: new (...args: unknown[]) => U): Collection<U>;
	/**
	 * Returns the first item whose value at a key matches, or `undefined` when
	 * none does. Pass an operator as the second argument to compare differently.
	 *
	 * @param key - Property key to check
	 * @param operatorOrValue - Operator or value
	 * @param value - Value (if operator provided)
	 * @returns First matching item, or undefined
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', age: 25 },
	 *   { name: 'Abigail', age: 28 },
	 *   { name: 'James', age: 25 },
	 * ])
	 *   .firstWhere('age', 25)
	 * // → { name: 'Taylor', age: 25 }
	 *
	 * @example With an operator:
	 * collect([
	 *   { name: 'Taylor', age: 25 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .firstWhere('age', '>', 26)
	 * // → { name: 'Abigail', age: 28 }
	 *
	 * @see {@link first} - get the first item that passes a callback
	 * @see {@link where} - get every matching item
	 *
	 * @category Finding
	 * @group First and last
	 */
	firstWhere(key: string, operatorOrValue?: WhereOperator | unknown, value?: unknown): T | undefined;
	/**
	 * Calls the callback for each item and its key, and returns the collection.
	 * Return `false` from the callback to stop the loop.
	 *
	 * @param callback - Function to execute for each item
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .each(n => console.log(n))
	 * // logs: 1, 2, 3
	 *
	 * @example Returning `false` stops the loop:
	 * collect([1, 2, 3])
	 *     .each(n => {
	 *   if (n === 2) return false
	 *   console
	 *       .log(n)
	 * })
	 * // logs: 1
	 *
	 * @see {@link tap} - pass the whole collection to a callback
	 * @see {@link map} - transform the items instead
	 * @see {@link eachSpread} - spread nested arrays into the callback
	 *
	 * @category Transforming
	 * @group Looping
	 */
	each(callback: (value: T, key: string) => unknown): this;
	/**
	 * Spreads each nested array into the callback as separate arguments, with the
	 * key last. Return `false` to stop the loop.
	 *
	 * @param callback - Function that receives spread arguments
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect([['John', 35], ['Jane', 28]])
	 *     .eachSpread((name, age) => {
	 *         console.log(`${name} is ${age} years old`);
	 *     })
	 * // Logs: "John is 35 years old"
	 * // Logs: "Jane is 28 years old"
	 *
	 * @example The key follows the spread values:
	 * collect([['a', 'b'], ['c', 'd']])
	 *     .eachSpread((first, second, key) => {
	 *         console.log(`${key}: ${first}, ${second}`);
	 *     })
	 *
	 * @example Returning `false` stops the loop:
	 * collect([[1, 2], [3, 4], [5, 6]])
	 *     .eachSpread((a, b) => {
	 *         if (a > 3) return false;
	 *         console.log(a + b);
	 *     })
	 * // Logs: 3, 7 (stops before [5, 6])
	 *
	 * @see {@link mapSpread} - transform with spread arguments
	 * @see {@link each} - loop without spreading
	 *
	 * @category Transforming
	 * @group Looping
	 */
	eachSpread(callback: (...args: (SpreadElement<T> | CollectionKey<CK>)[]) => unknown): this;
	/**
	 * Reduces the collection to a single value. The callback receives the carry,
	 * the item and its key, and returns the next carry.
	 *
	 * The first carry is the initial value. After that, it is what the previous
	 * call returned.
	 *
	 * @param callback - Function receiving (accumulator, value, key) and returning next accumulator
	 * @param initial - Starting value for the accumulator
	 * @returns Final accumulated value
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .reduce((carry, item) => carry + item, 0)
	 * // → 6
	 *
	 * @example Building an object:
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .reduce((carry, user) => {
	 *     carry[user.id] = user.name
	 *     return carry
	 *   }, {} as Record<number, string>)
	 * // → { 1: 'Taylor', 2: 'Abigail' }
	 *
	 * @see {@link reduceSpread} - carry several values at once
	 * @see {@link reduceWithKeys} - keep the Laravel name
	 * @see {@link reduceInto} - fill an object in place
	 *
	 * @category Aggregating
	 * @group Reducing
	 */
	reduce<U>(callback: (accumulator: U, value: T, key: string) => U, initial: U): U;
	/**
	 * Reduces the collection to several values at once. The callback receives each
	 * carry as a separate argument, then the item and its key, and returns the next
	 * carries as an array.
	 *
	 * @param callback - Function receiving (...accumulators, item, key) and returning new accumulators
	 * @param initial - Starting values for each accumulator
	 * @returns Final accumulated values as a tuple
	 *
	 * @example Sum and product in one pass:
	 * collect([1, 2, 3, 4])
	 *     .reduceSpread(
	 *         (sum, product, item) => [sum + item, product * item],
	 *         0, 1
	 *     )
	 * // → [10, 24]
	 *
	 * @see {@link reduce} - carry a single value
	 * @see {@link reduceInto} - fill an object in place
	 *
	 * @category Aggregating
	 * @group Reducing
	 */
	reduceSpread<U extends [] | unknown[]>(callback: (...args: [...U, T, string]) => NoInfer<U>, ...initial: U): U;
	/**
	 * Reduces the collection with access to each key. It works exactly like
	 * `reduce`, which already passes the key as the third argument, and exists for
	 * Laravel compatibility.
	 *
	 * @param callback - Function receiving (carry, value, key) and returning next carry
	 * @param initial - Starting value for the carry
	 * @returns Final accumulated value
	 *
	 * @example Building a keyed object:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .reduceWithKeys((carry, value, key) => {
	 *         carry[key] = value * 2
	 *         return carry
	 *     }, {} as Record<string, number>)
	 * // → { a: 2, b: 4, c: 6 }
	 *
	 * @see {@link reduce} - write the shorter name
	 *
	 * @category Aggregating
	 * @group Reducing
	 */
	reduceWithKeys<U>(callback: (carry: U, value: T, key: string) => U, initial: U): U;
	/**
	 * Fills the given object or array in place, then returns it. Unlike `reduce`,
	 * the callback changes the carry and returns nothing.
	 *
	 * @param initial - Object to mutate
	 * @param callback - Function receiving (carry, value, key) that mutates carry
	 * @returns The mutated initial object
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .reduceInto({ total: 0 }, (carry, item) => {
	 *         carry.total += item
	 *     })
	 * // → { total: 6 }
	 *
	 * @example Filling an array:
	 * collect([
	 *   { name: 'Taylor', active: true },
	 *   { name: 'Abigail', active: true },
	 *   { name: 'James', active: false },
	 * ])
	 *   .reduceInto([] as string[], (carry, user) => {
	 *     if (user.active) carry.push(user.name)
	 *   })
	 * // → ['Taylor', 'Abigail']
	 *
	 * @see {@link reduce} - return a new carry from each call
	 * @see {@link reduceSpread} - reduce to several values
	 *
	 * @category Aggregating
	 * @group Reducing
	 */
	reduceInto<U>(initial: U, callback: (carry: U, value: T, key: string) => void): U;
	/**
	 * Checks whether every item passes the callback, has a truthy value at a key,
	 * or matches a key, operator and value. An empty collection gives `true`.
	 *
	 * @param keyOrCallback - Property key or callback function
	 * @param operator - Comparison operator when using key/operator/value syntax
	 * @param value - Value to compare against
	 * @returns True if all items pass the test
	 *
	 * @example With a callback:
	 * collect([1, 2, 3])
	 *     .every(n => n < 10)
	 * // → true
	 *
	 * @example With a property key:
	 * collect([{ active: true }, { active: true }])
	 *     .every('active')
	 * // → true
	 *
	 * @example With a key, an operator and a value:
	 * collect([{ qty: 5 }, { qty: 10 }])
	 *     .every('qty', '>=', 5)
	 * // → true
	 *
	 * @see {@link some} - check whether any item passes
	 * @see {@link contains} - check whether a value exists
	 *
	 * @category Checking
	 * @group Every item
	 */
	every(keyOrCallback: string | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): boolean;
	/**
	 * Checks whether any item passes the callback or matches the value. It is an
	 * alias of `contains`, named after `Array.prototype.some`.
	 *
	 * @param keyOrCallback - Value to find, property key, or callback function
	 * @param operator - Comparison operator when using key/value syntax
	 * @param value - Value to compare against
	 * @returns True if any item passes the test
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .some(n => n > 4)
	 * // → true
	 *
	 * @see {@link contains} - keep the Laravel name
	 * @see {@link every} - check whether every item passes
	 *
	 * @category Checking
	 * @group Every item
	 */
	some(keyOrCallback: T | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): boolean;
	/**
	 * Returns the collection as indented JSON. The default indent is two spaces.
	 *
	 * @param indent - Number of spaces for indentation (default: 2)
	 * @returns Formatted JSON string
	 *
	 * @example
	 * collect({ name: 'Taylor', age: 25 })
	 *     .toPrettyJson()
	 * // → '{\n  "name": "Taylor",\n  "age": 25\n}'
	 *
	 * @example With an indent of 4:
	 * collect([1, 2, 3])
	 *     .toPrettyJson(4)
	 * // → '[\n    1,\n    2,\n    3\n]'
	 *
	 * @see {@link toJson} - get compact JSON
	 *
	 * @category Finding
	 * @group As plain values
	 */
	toPrettyJson(indent?: number): string;
	/**
	 * Returns a new collection with the same items. Use it to get a separate copy,
	 * or to turn a subclass back into a plain collection.
	 *
	 * @returns New Collection instance with the same items
	 *
	 * @example A separate copy:
	 * const original = collect([1, 2, 3])
	 * const copy = original.collect()
	 * // original and copy are separate instances
	 *
	 * @example In the middle of a chain:
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 *     .collect()
	 *     .filter(n => n > 2)
	 *     .all()
	 * // → [4, 6]
	 *
	 * @see {@link toBase} - turn a subclass into a plain collection
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	collect(): Collection<T>;
	/**
	 * Returns a plain collection with the same items. Use it on a subclass when you
	 * need a standard collection.
	 *
	 * @returns Base Collection instance
	 *
	 * @example From a subclass:
	 * class CustomCollection extends Collection {}
	 * const custom = new CustomCollection([1, 2, 3])
	 * const base = custom.toBase()
	 * // base instanceof Collection === true
	 *
	 * @see {@link collect} - get a new copy of the collection
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	toBase(): Collection<T>;
	/**
	 * Passes the collection to the callback and returns what the callback returns.
	 * Use it to end a chain with your own logic.
	 *
	 * @param callback - Function that receives the collection
	 * @returns Result of the callback
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .pipe(c => c.sum() * 2)
	 * // → 12
	 *
	 * @example With a condition:
	 * collect([
	 *   { name: 'Taylor' },
	 *   { name: 'Abigail' },
	 *   { name: 'James' },
	 * ])
	 *   .pipe(c => c.isEmpty() ? 'No users' : `${c.count()} users`)
	 * // → '3 users'
	 *
	 * @example With a function defined elsewhere:
	 * const formatUsers = (c: Collection<{ name: string }>) => c.pluck('name').join(', ')
	 * collect([{ name: 'Taylor' }, { name: 'Abigail' }])
	 *     .pipe(formatUsers)
	 * // → 'Taylor, Abigail'
	 *
	 * @see {@link tap} - run a callback and keep the collection
	 * @see {@link pipeInto} - pass the collection to a class constructor
	 * @see {@link pipeThrough} - pass it through several callbacks
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	pipe<U>(callback: (collection: this) => U): U;
	/**
	 * Creates an instance of the class with the collection as the constructor
	 * argument. Use it to wrap the collection in a domain object.
	 *
	 * @param classConstructor - Class to instantiate with the collection
	 * @returns New instance of the class
	 *
	 * @example
	 * class Report {
	 *     constructor(private data: Collection<number>) {}
	 *     summary() { return { total: this.data.sum(), avg: this.data.avg() }; }
	 * }
	 * collect([10, 20, 30])
	 *     .pipeInto(Report)
	 *     .summary()
	 * // → { total: 60, avg: 20 }
	 *
	 * @see {@link pipe} - pass the collection to a callback
	 * @see {@link mapInto} - create an instance for each item
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	pipeInto<U>(classType: new (collection: this) => U): U;
	/**
	 * Passes the collection through a list of callbacks and returns the last result.
	 * Each callback receives what the previous one returned.
	 *
	 * @param callbacks - Array of functions to pipe through
	 * @returns Final result after all callbacks
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .pipeThrough([
	 *         c => c.sum(),
	 *         n => n * 2,
	 *         n => `Total: ${n}`,
	 *     ])
	 * // → 'Total: 12'
	 *
	 * @example With reusable steps:
	 * const addTax = (c: Collection<number>) => c.map(p => p * 1.1)
	 * const round = (c: Collection<number>) => c.map(p => Math.round(p))
	 * collect([100, 200])
	 *     .pipeThrough([addTax, round])
	 *     .all()
	 * // → [110, 220]
	 *
	 * @see {@link pipe} - pass the collection to a single callback
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	pipeThrough<A>(callbacks: [(collection: this) => A]): A;
	pipeThrough<A, B>(callbacks: [(collection: this) => A, (value: A) => B]): B;
	pipeThrough<A, B, C>(callbacks: [(collection: this) => A, (value: A) => B, (value: B) => C]): C;
	pipeThrough<A, B, C, D>(callbacks: [(collection: this) => A, (value: A) => B, (value: B) => C, (value: C) => D]): D;
	pipeThrough<A, B, C, D, E>(
		callbacks: [(collection: this) => A, (value: A) => B, (value: B) => C, (value: C) => D, (value: D) => E],
	): E;
	pipeThrough<R = unknown>(callbacks: ((value: never) => unknown)[]): R;
	/**
	 * Passes the collection to the callback and returns the collection unchanged.
	 * Use it for logging or other side effects in the middle of a chain.
	 *
	 * @param callback - Function receiving the collection
	 * @returns The collection (unchanged)
	 *
	 * @example Logging in the middle of a chain:
	 * collect([1, 2, 3])
	 *   .map(n => n * 2)
	 *   .tap(c => console.log(c.all()))
	 *   .filter(n => n > 2)
	 *
	 * @see {@link each} - run a callback for each item
	 * @see {@link pipe} - return the callback's result instead
	 * @see {@link dump} - log the items
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	tap(callback?: (collection: this) => void): this;
	/**
	 * Logs the items to the console and returns the collection, so the chain goes
	 * on. Pass a label to tell several dumps apart.
	 *
	 * @param label - Optional label to display with the output
	 * @returns The collection (for chaining)
	 *
	 * @example In the middle of a chain:
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 *     .dump()              // Logs: [2, 4, 6]
	 *     .filter(n => n > 3)
	 *     .all()
	 * // → [4, 6]
	 *
	 * @example With a label:
	 * collect([1, 2, 3])
	 *     .dump('before filter')
	 *     .filter(n => n > 1)
	 *     .dump('after filter')
	 *     .all()
	 * // Logs: [1, 2, 3] 'before filter'
	 * // Logs: [2, 3] 'after filter'
	 *
	 * @see {@link dd} - dump and stop
	 * @see {@link tap} - run any callback in the middle of a chain
	 *
	 * @category Transforming
	 * @group Debugging
	 */
	dump(...args: unknown[]): this;
	/**
	 * Logs the items to the console, then throws to stop the script. The name is
	 * short for "dump and die."
	 *
	 * @param label - Optional label to display with the output
	 * @throws Always throws after dumping
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 *     .dd()
	 * // logs: [2, 4, 6], then throws
	 *
	 * @example With a label:
	 * collect([{ name: 'Ada', active: true }, { name: 'Alan', active: false }])
	 *     .where('active', true)
	 *     .dd('active users')
	 * // logs: 'active users', [{ name: 'Ada', active: true }], then throws
	 *
	 * @see {@link dump} - dump and carry on
	 *
	 * @category Transforming
	 * @group Debugging
	 */
	dd(...args: unknown[]): never;
	/**
	 * Checks that every item is of the given type, or one of a list of types, and
	 * returns the collection. Pass a `typeof` name such as `'number'` or a class.
	 * It throws `UnexpectedValueException` on the first item that does not match.
	 *
	 * @param types - Type or array of types to check against
	 * @returns The collection (for chaining)
	 * @throws UnexpectedValueException if any item doesn't match
	 *
	 * @example With a primitive type:
	 * collect([1, 2, 3])
	 *     .ensure('number')
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @example With a class:
	 * class User {}
	 * collect([new User(), new User()])
	 *     .ensure(User)
	 *     .all()
	 * // → [User, User]
	 *
	 * @example With several types:
	 * collect([1, 'hello', 2])
	 *     .ensure(['number', 'string'])
	 *     .all()
	 * // → [1, 'hello', 2]
	 *
	 * @example A mismatch throws:
	 * collect([1, 'hello'])
	 *     .ensure('number')
	 * // throws UnexpectedValueException
	 *
	 * @category Checking
	 * @group Every item
	 */
	ensure(type: string | (new (...args: never[]) => unknown) | (string | (new (...args: never[]) => unknown))[]): this;
	/**
	 * Returns the items on the given page, for a page size of `perPage`. Pages
	 * count from 1.
	 *
	 * @param page - Page number (1-indexed)
	 * @param perPage - Items per page
	 * @returns Collection of items for that page
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5, 6, 7, 8, 9])
	 *     .forPage(2, 3)
	 *     .all()
	 * // → [4, 5, 6]
	 *
	 * @example The first page:
	 * collect([1, 2, 3, 4, 5])
	 *     .forPage(1, 2)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @see {@link chunk} - split into chunks of a fixed size
	 * @see {@link take} - take the first n items
	 * @see {@link skip} - skip the first n items
	 *
	 * @category Filtering
	 * @group By position
	 */
	forPage(page: number, perPage: number): Collection<T>;
	/**
	 * Returns the value at a key of the first item, or the default value when there
	 * is none.
	 *
	 * @param key - Property key to retrieve
	 * @param defaultValue - Default value if not found
	 * @returns The value at the key from the first item
	 *
	 * @example
	 * collect([
	 *   { name: 'Taylor', role: 'Developer' },
	 *   { name: 'Abigail', role: 'Designer' },
	 * ])
	 *   .value('name')
	 * // → 'Taylor'
	 *
	 * @example With a default:
	 * collect([] as { name: string }[])
	 *     .value('name', 'Unknown')
	 * // → 'Unknown'
	 *
	 * @see {@link pluck} - get the values of every item
	 * @see {@link first} - get the first item
	 *
	 * @category Finding
	 * @group First and last
	 */
	value<K extends keyof T>(key: K): T[K] | undefined;
	value<K extends keyof T, D>(key: K, defaultValue: D | (() => D)): T[K] | D;
	/**
	 * Runs the callback when the condition is truthy and returns its result. The
	 * callback receives the collection and the condition's value. Pass a second
	 * callback to run when the condition is falsy. With no callback to run, the
	 * collection comes back unchanged.
	 *
	 * @param condition - Value or callback returning a value to test
	 * @param callback - Callback to execute when condition is truthy
	 * @param defaultCallback - Optional callback to execute when condition is falsy
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .when(true, c => c.map(n => n * 2))
	 *     .all()
	 * // → [2, 4, 6]
	 *
	 * @example The condition can be a callback:
	 * collect([1, 2, 3])
	 *     .when(c => c.count() > 2, c => c.take(2))
	 *     .all()
	 * // → [1, 2]
	 *
	 * @example With a callback for the falsy case:
	 * const filterActive = true
	 * collect([
	 *   { name: 'Desk', active: true },
	 *   { name: 'Chair', active: false },
	 * ])
	 *   .when(
	 *     filterActive,
	 *     c => c.where('active', true),
	 *     c => c
	 *   )
	 *   .all()
	 * // → [{ name: 'Desk', active: true }]
	 *
	 * @see {@link unless} - run a callback when the condition is falsy
	 * @see {@link whenEmpty} - run a callback when the collection is empty
	 * @see {@link whenNotEmpty} - run a callback when the collection has items
	 *
	 * @category Transforming
	 * @group Branching
	 */
	when<V, U = this>(
		value: V | ((self: this) => V),
		callback?: (self: this, value: V) => U,
		defaultCallback?: (self: this, value: V) => U,
	): this | U;
	/**
	 * Runs the callback when the condition is falsy and returns its result. It is
	 * the inverse of `when`. Pass a second callback to run when the condition is
	 * truthy.
	 *
	 * @param condition - Value or callback returning a value to test
	 * @param callback - Callback to execute when condition is falsy
	 * @param defaultCallback - Optional callback to execute when condition is truthy
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example Filtering for everyone but admins:
	 * const isAdmin = false
	 * collect([
	 *   { title: 'Public Post', public: true },
	 *   { title: 'Draft', public: false },
	 * ])
	 *   .unless(isAdmin, c => c.where('public', true))
	 *   .all()
	 * // → [{ title: 'Public Post', public: true }]
	 *
	 * @example With a callback for the truthy case:
	 * const showAll = true
	 * collect([
	 *   { title: 'Published', published: true },
	 *   { title: 'Draft', published: false },
	 * ])
	 *   .unless(
	 *     showAll,
	 *     c => c.where('published', true),
	 *     c => c
	 *   )
	 *   .all()
	 * // → [{ title: 'Published', published: true }, { title: 'Draft', published: false }]
	 *
	 * @see {@link when} - run a callback when the condition is truthy
	 * @see {@link unlessEmpty} - run a callback when the collection is not empty
	 * @see {@link unlessNotEmpty} - run a callback when the collection is empty
	 *
	 * @category Transforming
	 * @group Branching
	 */
	unless<V, U = this>(
		value: V | ((self: this) => V),
		callback?: (self: this, value: V) => U,
		defaultCallback?: (self: this, value: V) => U,
	): this | U;
	/**
	 * Runs the callback when the collection is empty and returns its result. Pass a
	 * second callback to run when it is not.
	 *
	 * @param callback - Callback to execute when collection is empty
	 * @param defaultCallback - Optional callback to execute when collection is not empty
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example Filling in a default:
	 * collect([] as string[])
	 *     .whenEmpty(c => c.push('default'))
	 *     .all()
	 * // → ['default']
	 *
	 * @example Logging the empty state:
	 * collect([])
	 *   .whenEmpty(() => console.log('No results found'))
	 * // logs: 'No results found'
	 *
	 * @see {@link whenNotEmpty} - run a callback when the collection has items
	 * @see {@link when} - run a callback on any condition
	 * @see {@link isEmpty} - check whether the collection is empty
	 *
	 * @category Transforming
	 * @group Branching
	 */
	whenEmpty<U = this>(callback: (collection: this) => U): this | U;
	whenEmpty<U, D>(callback: (collection: this) => U, defaultCallback: (collection: this) => D): U | D;
	/**
	 * Runs the callback when the collection has items and returns its result. Pass
	 * a second callback to run when it is empty.
	 *
	 * @param callback - Callback to execute when collection has items
	 * @param defaultCallback - Optional callback to execute when collection is empty
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example Working only on a collection with items:
	 * collect([
	 *   { id: 1, total: 100 },
	 *   { id: 2, total: 200 },
	 * ])
	 *   .whenNotEmpty(c => c.pluck('total'))
	 *   .all()
	 * // → [100, 200]
	 *
	 * @example With a callback for the empty case:
	 * collect([{ name: 'Taylor' }])
	 *   .whenNotEmpty(
	 *     c => c.first(),
	 *     () => 'No results'
	 *   )
	 * // → { name: 'Taylor' }
	 *
	 * @see {@link whenEmpty} - run a callback when the collection is empty
	 * @see {@link unlessEmpty} - call it by its alias
	 * @see {@link isNotEmpty} - check whether the collection has items
	 *
	 * @category Transforming
	 * @group Branching
	 */
	whenNotEmpty<U = this>(callback: (collection: this) => U): this | U;
	whenNotEmpty<U, D>(callback: (collection: this) => U, defaultCallback: (collection: this) => D): U | D;
	/**
	 * Runs the callback when the collection has items. It is an alias of
	 * `whenNotEmpty`.
	 *
	 * @param callback - Callback to execute when collection has items
	 * @param defaultCallback - Optional callback to execute when collection is empty
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .unlessEmpty(c => c.map(n => n * 2))
	 *     .all()
	 * // → [2, 4, 6]
	 *
	 * @example On an empty collection, the callback does not run:
	 * collect([] as string[])
	 *     .unlessEmpty(c => c.push('item'))
	 *     .all()
	 * // → []
	 *
	 * @see {@link whenNotEmpty} - get the same result under a clearer name
	 * @see {@link unlessNotEmpty} - run a callback when the collection is empty
	 *
	 * @category Transforming
	 * @group Branching
	 */
	unlessEmpty<U = this>(callback: (collection: this) => U): this | U;
	unlessEmpty<U, D>(callback: (collection: this) => U, defaultCallback: (collection: this) => D): U | D;
	/**
	 * Runs the callback when the collection is empty. It is an alias of
	 * `whenEmpty`.
	 *
	 * @param callback - Callback to execute when collection is empty
	 * @param defaultCallback - Optional callback to execute when collection has items
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example Filling in a default:
	 * collect([])
	 *     .unlessNotEmpty(() => collect(['No data']))
	 *     .all()
	 * // → ['No data']
	 *
	 * @example On a collection with items, the callback does not run:
	 * collect([1, 2, 3])
	 *     .unlessNotEmpty(() => collect(['default']))
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link whenEmpty} - get the same result under a clearer name
	 * @see {@link unlessEmpty} - run a callback when the collection is not empty
	 *
	 * @category Transforming
	 * @group Branching
	 */
	unlessNotEmpty<U = this>(callback: (collection: this) => U): this | U;
	unlessNotEmpty<U, D>(callback: (collection: this) => U, defaultCallback: (collection: this) => D): U | D;
	/**
	 * Checks whether a key exists. It mirrors PHP's `ArrayAccess` and is used
	 * internally for array-like access.
	 *
	 * @param key - Key to check
	 * @returns True if the key exists
	 *
	 * @example
	 * collect({ a: 1, b: 2 })
	 *     .offsetExists('a')
	 * // → true
	 *
	 * @example With an index:
	 * collect(['x', 'y', 'z'])
	 *     .offsetExists(1)
	 * // → true
	 *
	 * @see {@link has} - check keys the usual way
	 * @see {@link offsetGet} - get the value at a key
	 *
	 * @category Checking
	 * @group Keys
	 */
	offsetExists(key: string | number): boolean;
	/**
	 * Returns the value at a key, or `undefined` when the key is missing. It
	 * mirrors PHP's `ArrayAccess`. Unlike `get`, it takes no default value.
	 *
	 * @param key - The key to retrieve
	 * @returns The value at the given key, or `undefined` if not found
	 *
	 * @example
	 * collect({ name: 'Taylor', role: 'Developer' })
	 *     .offsetGet('name')
	 * // → 'Taylor'
	 *
	 * @example With an index:
	 * collect(['a', 'b', 'c'])
	 *     .offsetGet(1)
	 * // → 'b'
	 *
	 * @see {@link get} - read a key with a default value
	 * @see {@link offsetExists} - check whether a key exists
	 * @see {@link offsetSet} - set the value at a key
	 *
	 * @category Finding
	 * @group By key
	 */
	offsetGet(key: string | number): T;
	/**
	 * Sets the value at a key. With a `null` key, the value is appended, like
	 * `push`. It mirrors PHP's `ArrayAccess`, and the collection changes in place.
	 *
	 * @param key - The key to set, or null to append
	 * @param value - The value to set
	 *
	 * @example By key:
	 * const collection = collect({ a: 1 })
	 * collection.offsetSet('b', 2)
	 * collection.all()
	 * // → { a: 1, b: 2 }
	 *
	 * @example A `null` key appends:
	 * const collection = collect([1, 2])
	 * collection.offsetSet(null, 3)
	 * collection.all()
	 * // → [1, 2, 3]
	 *
	 * @example An existing key gets the new value:
	 * const collection = collect({ name: 'John' })
	 * collection.offsetSet('name', 'Jane')
	 * collection.get('name')
	 * // → 'Jane'
	 *
	 * @see {@link put} - set values the usual way
	 * @see {@link push} - append to the collection
	 * @see {@link offsetGet} - get the value at a key
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	offsetSet(key: string | number | null, value: T): void;
	/**
	 * Removes the value at a key. It mirrors PHP's `ArrayAccess`, and the
	 * collection changes in place, like `forget`.
	 *
	 * @param key - The key to remove
	 *
	 * @example By key:
	 * const collection = collect({ a: 1, b: 2, c: 3 })
	 * collection.offsetUnset('b')
	 * collection.all()
	 * // → { a: 1, c: 3 }
	 *
	 * @example By index, the list closes the gap:
	 * const collection = collect(['x', 'y', 'z'])
	 * collection.offsetUnset(1)
	 * collection.all()
	 * // → ['x', 'z']
	 *
	 * @see {@link forget} - remove items the usual way
	 * @see {@link pull} - remove a value and return it
	 * @see {@link offsetSet} - set the value at a key
	 *
	 * @category Transforming
	 * @group Adding and removing items
	 */
	offsetUnset(key: string | number): void;
	/**
	 * Pairs the collection with a related collection and returns a
	 * `WithCollection`. Its methods pass each item along with the related items
	 * that belong to it, as in an ORM.
	 *
	 * @param related - Collection of related items
	 * @returns WithCollection for chained operations
	 *
	 * @example Users with their orders:
	 * const users = collect([{ id: 1, name: 'Alice' }]);
	 * const orders = collect([{ userId: 1, total: 100 }]);
	 * users.with(orders).map((user, related) => ({
	 *   ...user,
	 *   orderCount: related.count(),
	 * }))
	 *
	 * @see {@link crossJoin} - build every combination of two collections
	 * @see {@link zip} - pair items by index
	 *
	 * @category Combining
	 * @group Pairing
	 */
	with<U>(related: ProxiedCollection<U, CollectionKind>): WithCollection<T, U>;
	/**
	 * Returns a lazy collection over the same items.
	 *
	 * A lazy collection runs its steps only when you ask for results, one item at a
	 * time. A chain that ends in `take` or `first` stops as soon as it has enough,
	 * which saves time and memory on large inputs.
	 *
	 * @returns A LazyCollection wrapping the same items
	 *
	 * @example Only the items needed for the result are processed:
	 * collect([1, 2, 3, 4, 5])
	 *     .lazy()
	 *     .map(n => n * 2)
	 *     .filter(n => n > 4)
	 *     .take(2)
	 *     .all()
	 * // → [6, 8]
	 *
	 * @example On a large input:
	 * const hugeArray = Array.from({ length: 1000000 }, (_, i) => i)
	 * collect(hugeArray)
	 *     .lazy()
	 *     .filter(n => n % 1000 === 0)
	 *     .map(n => n * 2)
	 *     .take(10)
	 *     .all()
	 * // Only processes items until 10 matches found
	 *
	 * @example `collect` turns it back into a regular collection:
	 * collect(['a', 'b', 'c'])
	 *     .lazy()
	 *     .map(s => s.toUpperCase())
	 *     .collect()  // Convert back to eager Collection
	 *     .join(', ')
	 * // → 'A, B, C'
	 *
	 * @see {@link collect} - turn a lazy collection back into a regular one
	 *
	 * @category Transforming
	 * @group Passing the collection on
	 */
	lazy(): ProxiedLazyCollection<T>;
	/**
	 * Returns the first item, or the first that passes the callback, and stops
	 * looking at the first match. It is faster than `.lazy().first()` because it
	 * creates no lazy collection.
	 *
	 * @param callback - Optional predicate function to test each item
	 * @returns The first matching item, or undefined if none found
	 *
	 * @example Without a callback:
	 * collect([1, 2, 3]).lazyFirst()
	 * // → 1
	 *
	 * @example With a callback:
	 * collect([1, 2, 3, 4, 5])
	 *     .lazyFirst(n => n > 3)
	 * // → 4
	 *
	 * @see {@link first} - get the first item the standard way
	 * @see {@link lazy} - get a lazy collection
	 *
	 * @category Searching
	 * @group First and last
	 */
	lazyFirst(callback?: (value: T, key: number) => boolean): T | undefined;
}

/** The full Collection: CoreCollection with every method attached. */
export interface Collection<T, CK extends CollectionKind = 'array'>
	extends CoreCollection<T, CK>,
		CollectionMethods<T, CK> {}

/**
 * The Collection constructor. At runtime this is CoreCollection; once
 * collect.ts has attached every method it carries the full {@link Collection} API.
 */
export const Collection: CollectionConstructor = CoreCollection as unknown as CollectionConstructor;
