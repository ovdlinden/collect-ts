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
 *   interface CollectionMacros<T> {
 *     toUpper: T extends string ? () => ProxiedCollection<string> : never;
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
	times<T>(n: number, callback?: (index: number) => T): ProxiedLazyCollection<T | number>;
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
	times<T>(n: number, callback?: (index: number) => T): ProxiedAsyncLazyCollection<T | number>;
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
	new <T, CK extends CollectionKind = 'array'>(
		items?: CollectInput<T> | CoreCollection<T, CollectionKind>,
		isAssociative?: boolean,
	): Collection<T, CK>;
	readonly prototype: Collection<unknown, CollectionKind>;
	macro(name: string, fn: (...args: never[]) => unknown): void;
	hasMacro(name: string): boolean;
	flushMacros(): void;
	getMacro(name: string): ((...args: unknown[]) => unknown) | undefined;
	/**
	 * The `make` method creates a new collection instance from the given items.
	 * You may pass an array, an object, or an existing collection:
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
	 */
	make<U>(items?: Items<U> | CollectionParam<U>): Collection<U>;
	/**
	 * The `wrap` method will wrap the given value in a collection. If the given
	 * value is already a collection, it will be returned unchanged:
	 *
	 * @param value - Value to wrap
	 * @returns Collection containing the value
	 *
	 * @example
	 * Collection.wrap([1, 2, 3])
	 * // → Collection [1, 2, 3]
	 *
	 * @example If the given value is a single item, it becomes a one-element collection:
	 * Collection.wrap('hello')
	 * // → Collection ['hello']
	 *
	 * @example If the value is already a collection, it is returned unchanged:
	 * Collection.wrap(collect([1, 2]))
	 * // → Collection [1, 2]
	 *
	 * @category Creating
	 */
	wrap<U>(value: Iterable<U> | U): Collection<U>;
	/**
	 * The `unwrap` method returns the underlying items from the given value.
	 * If the value is a collection, the underlying array is returned. If the
	 * value is already an array, it is returned unchanged:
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
	 */
	unwrap<U>(value: U[] | CollectionParam<U>): U[];
	/**
	 * The `empty` method returns an empty collection. This is useful when you
	 * need a typed empty collection as a starting point:
	 *
	 * @returns Empty collection
	 *
	 * @example
	 * Collection.empty()
	 * // → Collection []
	 *
	 * @example You may specify a type parameter for type safety:
	 * Collection.empty<User>()
	 * // → Collection<User> []
	 *
	 * @category Creating
	 */
	empty<U>(): Collection<U>;
	/**
	 * The `range` method creates a collection containing numbers within a specified range.
	 *
	 * Works in both directions: ascending when `from < to`, descending otherwise.
	 *
	 * @param from - Start of range (inclusive)
	 * @param to - End of range (inclusive)
	 * @returns Collection of integers
	 *
	 * @example In ascending order:
	 * Collection.range(1, 5)
	 * // → Collection [1, 2, 3, 4, 5]
	 *
	 * @example In descending order:
	 * Collection.range(5, 1)
	 * // → Collection [5, 4, 3, 2, 1]
	 *
	 * @see {@link times} - Generate by calling a function N times
	 *
	 * @category Transforming
	 */
	range(from: number, to: number): Collection<number>;
	/**
	 * The `times` method creates a new collection by invoking the given closure a specified number of times.
	 *
	 * The callback receives 1-based indices (1, 2, 3...). Without a callback,
	 * returns a collection of numbers 1 through N.
	 *
	 * @param number - How many times to call the callback
	 * @param callback - Function receiving the 1-based index
	 * @returns Collection of callback results
	 *
	 * @example You may also pass a callback:
	 * Collection.times(3, i => i * 2)
	 * // → Collection [2, 4, 6]
	 *
	 * @example Without a callback, it returns numbers 1 through N:
	 * Collection.times(3)
	 * // → Collection [1, 2, 3]
	 *
	 * @see {@link range} - Generate a range between two numbers
	 *
	 * @category Transforming
	 */
	times<U>(number: number, callback?: (index: number) => U): Collection<U | number>;
	/**
	 * The `fromJson` method creates a collection from a JSON string:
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
	 */
	fromJson<U>(json: string): Collection<U>;
}

/** Every Collection method beyond the minimal CoreCollection. */
export interface CollectionMethods<T, CK extends CollectionKind = 'array'> {
	/**
	 * The `get` method returns the item at a given key. If the key does not exist,
	 * `null` is returned. Optionally, pass a default value as the second argument.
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
	 * @example With default value:
	 * collect({ name: 'Taylor' })
	 *     .get('age', 25)
	 * // → 25
	 *
	 * @example With callback default:
	 * collect({ name: 'Taylor' })
	 *     .get('age', () => Date.now())
	 * // → current timestamp
	 *
	 * @example Nested key with dot notation:
	 * collect({ user: { name: 'Taylor' } })
	 *     .get('user.name')
	 * // → 'Taylor'
	 *
	 * @see {@link pull} - to get and remove from collection
	 * @see {@link first} - to get first item
	 *
	 * @category Finding
	 */
	get(key: string | number | null, defaultValue?: T | (() => T)): T | undefined;
	/**
	 * The `getOrPut` method retrieves the value for the given key. If the key does not
	 * exist, the default value is stored in the collection and returned.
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
	 * @example With callback:
	 * const collection = collect({ name: 'Taylor' })
	 * collection.getOrPut('timestamp', () => Date.now())
	 * // → current timestamp (computed only if key doesn't exist)
	 *
	 * @see {@link get} - Get without setting default
	 * @see {@link put} - Set value by key
	 *
	 * @category Finding
	 */
	getOrPut(key: string | number | null, value: T | (() => T) | null): T;
	/**
	 * The `first` method returns the first element in the collection that passes a given truth test.
	 *
	 * You may also call the method with no arguments to get the first element. If the collection
	 * is empty, the default value or undefined is returned.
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
	 * @example You may also pass a callback:
	 * collect([1, 2, 3, 4])
	 *     .first(n => n > 2)
	 * // → 3
	 *
	 * @example You may also pass a default:
	 * collect([])
	 *     .first(null, 'default')
	 * // → 'default'
	 *
	 * @see {@link last} - Get the last item instead
	 * @see {@link firstOrFail} - throwing when no item found
	 * @see {@link sole} - Get the only item, throws if not exactly one
	 * @see {@link firstWhere} - Find by key/value pair
	 *
	 * @category Finding
	 */
	first<S extends T>(callback: (value: T, key: string) => value is S): S | undefined;
	first<S extends T, D>(callback: (value: T, key: string) => value is S, defaultValue: D | (() => D)): S | D;
	first(callback?: ((value: T, key: string) => boolean) | null): T | undefined;
	first<D>(callback: ((value: T, key: string) => boolean) | null | undefined, defaultValue: D | (() => D)): T | D;
	/**
	 * The `last` method returns the last element in the collection that passes a given truth test.
	 *
	 * You may also call the method with no arguments to get the last element. If the collection
	 * is empty, the default value or undefined is returned.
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
	 * @example You may also pass a callback:
	 * collect([1, 2, 3, 4])
	 *     .last(n => n < 3)
	 * // → 2
	 *
	 * @see {@link first} - Get the first item instead
	 * @see {@link pop} - Remove and return the last item
	 *
	 * @category Finding
	 */
	last<S extends T>(callback: (value: T, key: string) => value is S): S | undefined;
	last<S extends T, D>(callback: (value: T, key: string) => value is S, defaultValue: D | (() => D)): S | D;
	last(callback?: ((value: T, key: string) => boolean) | null): T | undefined;
	last<D>(callback: ((value: T, key: string) => boolean) | null | undefined, defaultValue: D | (() => D)): T | D;
	/**
	 * The `keys` method returns all of the collection's keys as a new collection.
	 * For array-backed collections, this returns the numeric indices as strings.
	 *
	 * @returns Collection of keys
	 *
	 * @example For an associative collection:
	 * collect({ a: 1, b: 2 }).keys()
	 * // → Collection ['a', 'b']
	 *
	 * @example For an array collection:
	 * collect([10, 20, 30]).keys()
	 * // → Collection ['0', '1', '2']
	 *
	 * @see {@link values} - Get all values
	 * @see {@link has} - Check if a key exists
	 *
	 * @category Finding
	 */
	keys(): Collection<string>;
	/**
	 * The `values` method returns all of the collection's values as a new
	 * collection with reset, sequential integer keys.
	 *
	 * @returns Collection of values
	 *
	 * @example For an associative collection:
	 * collect({ a: 1, b: 2, c: 3 }).values()
	 * // → Collection [1, 2, 3]
	 *
	 * @example To reset keys after filtering:
	 * collect([1, 2, 3, 4, 5])
	 *     .filter(n => n > 2)
	 *     .values()
	 * // → Collection [3, 4, 5]
	 *
	 * @see {@link keys} - Get all keys
	 * @see {@link all} - Get the raw underlying data
	 *
	 * @category Finding
	 */
	values(): Collection<T>;
	/**
	 * The `map` method iterates over the collection and passes each value to the given callback.
	 * The callback is free to modify the item and return it, thus forming a new collection of
	 * modified items.
	 *
	 * @param callback - Function to transform each item. Receives value and key.
	 * @returns New collection with transformed items
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 * // → Collection [2, 4, 6]
	 *
	 * @example To extract a property:
	 * collect([
	 *   { name: 'Taylor' },
	 *   { name: 'Abigail' },
	 * ])
	 *   .map(u => u.name)
	 * // → ['Taylor', 'Abigail']
	 *
	 * @see {@link pluck} - Extract a single property by key
	 * @see {@link mapWithKeys} - Transform and change keys
	 * @see {@link flatMap} - Map and flatten results
	 * @see {@link transform} - Mutate the collection in place
	 *
	 * @category Transforming
	 */
	map<U>(callback: (value: T, key: CollectionKey<CK>) => U): Collection<U, CK>;
	/**
	 * The `mapWithKeys` method iterates through the collection and passes each value
	 * to the given callback. The callback should return an associative array containing
	 * a single key/value pair.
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
	 * @see {@link map} - Transform values keeping original keys
	 * @see {@link keyBy} - Key by a property without transforming values
	 *
	 * @category Transforming
	 */
	mapWithKeys<U>(callback: (value: T, key: string) => [string, U]): Collection<U, 'assoc'>;
	/**
	 * The `mapToDictionary` method runs the given callback over each item and groups
	 * the returned values by their keys.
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
	 * @see {@link mapToGroups} - Similar but returns nested Collections
	 * @see {@link groupBy} - Group by key without value transformation
	 *
	 * @category Transforming
	 */
	mapToDictionary<U>(callback: (value: T, key: string) => [string, U]): Collection<U[], 'assoc'>;
	/**
	 * The `mapToGroups` method groups the collection's items by the given callback.
	 * The callback returns a [key, value] tuple that determines the grouping.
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
	 * @see {@link mapToDictionary} - Similar but returns plain arrays
	 * @see {@link groupBy} - Group by key without value transformation
	 *
	 * @category Transforming
	 */
	mapToGroups<K extends string, V>(callback: (value: T, key: string) => [K, V]): Collection<Collection<V>, 'assoc'>;
	/**
	 * The `mapInto` method iterates over the collection and creates a new instance
	 * of the given class for each item, passing the item value and key to the constructor.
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
	 * @see {@link map} - Transform with arbitrary callback
	 * @see {@link pipeInto} - Pass entire collection to constructor
	 *
	 * @category Transforming
	 */
	mapInto<U>(classType: new (value: T, key: CollectionKey<CK>) => U): Collection<U, CK>;
	/**
	 * The `mapSpread` method iterates over the collection's items, passing each nested
	 * item value into the given callback as separate arguments.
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
	 * @example You may also access the key:
	 * collect([['Taylor', 'Laravel'], ['Caleb', 'Livewire']])
	 *     .mapSpread((name, project, key) => `${key}: ${name} - ${project}`)
	 *     .all()
	 * // → ['0: Taylor - Laravel', '1: Caleb - Livewire']
	 *
	 * @see {@link eachSpread} - Iterate without transforming
	 * @see {@link flatMap} - Map and flatten results
	 *
	 * @category Transforming
	 */
	mapSpread<U>(callback: (...args: unknown[]) => U): Collection<U, CK>;
	/**
	 * Map each item then flatten the results by one level.
	 *
	 * @param callback - Function returning an array for each item
	 * @returns New collection with mapped and flattened results
	 *
	 * @example
	 * collect([[1, 2], [3, 4]])
	 *     .flatMap(arr => arr.map(n => n * 2))
	 * // → Collection [2, 4, 6, 8]
	 *
	 * @see {@link map} - Transform without flattening
	 * @see {@link flatten} - Flatten without mapping
	 * @see {@link collapse} - Flatten arrays of arrays
	 *
	 * @category Transforming
	 */
	flatMap<U>(callback: (value: T, key: CollectionKey<CK>) => U[]): Collection<U, CK>;
	/**
	 * The `filter` method filters the collection using the given callback, keeping only
	 * items that pass a given truth test. If no callback is supplied, all falsy values
	 * (`false`, `null`, `undefined`, `0`, `''`) are removed.
	 *
	 * @param callback - Function to test each item. Receives value and key. If omitted, removes falsy values.
	 * @returns New collection containing only items that passed the test
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .filter(n => n > 2)
	 * // → [3, 4]
	 *
	 * @example To remove falsy values, call without arguments:
	 * collect([0, 1, '', 'hello', null])
	 *     .filter()
	 * // → [1, 'hello']
	 *
	 * @see {@link reject} - the inverse (keeps items that fail)
	 * @see {@link where} - Filter by key/value instead of callback
	 *
	 * @category Filtering
	 */
	filter<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): Collection<S, CK>;
	filter(callback?: (value: T, key: CollectionKey<CK>) => boolean): Collection<T, CK>;
	/**
	 * The `reject` method filters the collection using the given callback, removing
	 * items that pass the truth test. It is the inverse of the `filter` method.
	 *
	 * @param callback - Function to test each item, or a value to reject by loose equality
	 * @returns New collection with matching items removed
	 *
	 * @example
	 * collect([1, 2, 3, 4])
	 *     .reject(n => n > 2)
	 * // → [1, 2]
	 *
	 * @example You may also pass a value directly to reject by loose equality:
	 * collect([1, null, 3])
	 *     .reject(null)
	 * // → [1, 3]
	 *
	 * @see {@link filter} - the inverse (keeps items that pass)
	 * @see {@link whereNotIn} - excluding items in an array
	 *
	 * @category Filtering
	 */
	reject<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): Collection<Exclude<T, S>, CK>;
	reject(callback: T | ((value: T, key: CollectionKey<CK>) => boolean)): Collection<T, CK>;
	/**
	 * The `collapse` method collapses a collection of arrays into a single, flat collection.
	 * It merges the elements of nested arrays or Collections into one level.
	 *
	 * @returns New collection with all nested arrays merged into one
	 *
	 * @example
	 * collect([[1, 2], [3, 4], [5]])
	 *     .collapse()
	 * // → [1, 2, 3, 4, 5]
	 *
	 * @example You may also use nested Collections:
	 * collect([collect([1, 2]), collect([3, 4])])
	 *     .collapse()
	 * // → [1, 2, 3, 4]
	 *
	 * @see {@link flatten} - Recursively flatten to any depth
	 * @see {@link flatMap} - Map then collapse
	 *
	 * @category Transforming
	 */
	collapse(): Collection<Collapse<T>>;
	/**
	 * The `collapseWithKeys` method collapses a collection of arrays into a single, flat
	 * collection while preserving the original keys.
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
	 * @see {@link collapse} - Collapse without preserving keys
	 * @see {@link flatten} - Flatten nested structures
	 *
	 * @category Transforming
	 */
	collapseWithKeys(): Collection<unknown>;
	/**
	 * The `flatten` method flattens a multi-dimensional collection into a single dimension.
	 * You may optionally pass a depth argument to limit how many levels deep the flattening
	 * should go.
	 *
	 * @param depth - Maximum depth to flatten (default: infinite)
	 * @returns New collection with nested arrays flattened
	 *
	 * @example To flatten all levels:
	 * collect([[1, [2, [3]]], [4]])
	 *     .flatten()
	 * // → [1, 2, 3, 4]
	 *
	 * @example To flatten just one level:
	 * collect([[1, [2]], [3]])
	 *     .flatten(1)
	 * // → [1, [2], 3]
	 *
	 * @see {@link collapse} - Flatten by exactly one level
	 * @see {@link dot} - Flatten to dot notation keys
	 *
	 * @category Transforming
	 */
	flatten(): Collection<FlattenDepth<T, 20>>;
	flatten(depth: 1): Collection<Collapse<T>>;
	flatten(depth: 2): Collection<Collapse<Collapse<T>>>;
	flatten(depth: 3): Collection<Collapse<Collapse<Collapse<T>>>>;
	flatten(depth: 4): Collection<Collapse<Collapse<Collapse<Collapse<T>>>>>;
	flatten(depth: 5): Collection<Collapse<Collapse<Collapse<Collapse<Collapse<T>>>>>>;
	flatten(depth: number): Collection<unknown>;
	/**
	 * The `flip` method swaps the collection's keys with their corresponding values. Values
	 * are converted to strings since object keys must be strings.
	 *
	 * @returns New collection with keys and values swapped
	 *
	 * @example
	 * collect({ name: 'taylor', framework: 'laravel' })
	 *     .flip()
	 * // → { taylor: 'name', laravel: 'framework' }
	 *
	 * @example For an array, keys become values:
	 * collect(['a', 'b', 'c'])
	 *     .flip()
	 * // → { a: '0', b: '1', c: '2' }
	 *
	 * @see {@link keys} - Get just the keys
	 * @see {@link values} - Get just the values
	 *
	 * @category Transforming
	 */
	flip(): Collection<string, 'assoc'>;
	/**
	 * Split the collection into chunks of the given size.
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
	 * @see {@link split} - Split into N groups
	 * @see {@link sliding} - Create overlapping windows
	 * @see {@link groupBy} - Group by key/callback
	 *
	 * @category Grouping
	 */
	chunk(size: number, preserveKeys?: boolean): Collection<Collection<T>>;
	/**
	 * The `chunkBy` method breaks the collection into multiple, smaller collections
	 * by grouping adjacent items that have the same value for a given key or callback.
	 * Unlike `groupBy`, items with the same value that are not adjacent are placed in
	 * separate chunks.
	 *
	 * @example To chunk adjacent equal values:
	 * collect([1, 1, 2, 2, 1])
	 *     .chunkBy(value => value)
	 *     .toArray()
	 * // → [[1, 1], [2, 2], [1]]
	 *
	 * @example To chunk by a key:
	 * collect([
	 *     { name: 'Desk', parent: 'office' },
	 *     { name: 'Chair', parent: 'office' },
	 *     { name: 'Lamp', parent: 'home' },
	 * ]).chunkBy('parent')
	 *     .map(chunk => chunk.pluck('name').all())
	 *     .all()
	 * // → [['Desk', 'Chair'], ['Lamp']]
	 *
	 * @see {@link chunkWhile} - Chunk with a custom condition
	 * @see {@link groupBy} - Group all equal values, adjacent or not
	 *
	 * @category Grouping
	 */
	chunkBy(keyOrCallback: ValueRetriever<T, unknown>, preserveKeys?: boolean): Collection<Collection<T>>;
	/**
	 * The `chunkWhile` method breaks the collection into multiple, smaller collections
	 * based on the evaluation of the given callback.
	 *
	 * @param callback - Function that returns true to continue the current chunk
	 * @returns Collection of collections
	 *
	 * @example Group consecutive ascending numbers:
	 * collect([1, 2, 3, 5, 6, 10])
	 *     .chunkWhile((value, key, chunk) =>
	 *         chunk.last() === value - 1
	 *     )
	 *     .toArray()
	 * // → [[1, 2, 3], [5, 6], [10]]
	 *
	 * @example Group by first letter:
	 * collect(['apple', 'apricot', 'banana', 'berry'])
	 *     .chunkWhile((value, key, chunk) =>
	 *         chunk.first()?.[0] === value[0]
	 *     )
	 *     .toArray()
	 * // → [['apple', 'apricot'], ['banana', 'berry']]
	 *
	 * @see {@link chunk} - Fixed-size chunks
	 * @see {@link groupBy} - Group by key/callback
	 *
	 * @category Grouping
	 */
	chunkWhile(callback: (value: T, key: string, chunk: Collection<T>) => boolean): Collection<Collection<T>>;
	/**
	 * The `split` method breaks a collection into the given number of groups,
	 * distributing extra items across earlier groups to balance sizes.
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
	 * @example With even division:
	 * collect([1, 2, 3, 4, 5, 6])
	 *     .split(3)
	 *     .toArray()
	 * // → [[1, 2], [3, 4], [5, 6]]
	 *
	 * @see {@link splitIn} - Split with fewer groups allowed
	 * @see {@link chunk} - Fixed-size chunks
	 *
	 * @category Grouping
	 */
	split(numberOfGroups: number): Collection<Collection<T>>;
	/**
	 * The `splitIn` method breaks a collection into the given number of groups,
	 * filling non-terminal groups completely before allocating the remainder
	 * to the final group.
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
	 * @see {@link split} - Balanced distribution
	 * @see {@link chunk} - Fixed-size chunks
	 *
	 * @category Grouping
	 */
	splitIn(numberOfGroups: number): Collection<Collection<T>>;
	/**
	 * The `slice` method returns a slice of the collection starting at the
	 * given index. You may pass a second argument to limit the size of the
	 * returned slice.
	 *
	 * @param offset - The starting index (0-based)
	 * @param length - Optional maximum number of items to include
	 * @returns New collection containing the slice
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5]).slice(2)
	 * // → Collection [3, 4, 5]
	 *
	 * @example You may also pass a length limit:
	 * collect([1, 2, 3, 4, 5]).slice(1, 2)
	 * // → Collection [2, 3]
	 *
	 * @example With a negative offset, it counts from the end:
	 * collect([1, 2, 3, 4, 5]).slice(-2)
	 * // → Collection [4, 5]
	 *
	 * @see {@link take} - Take items from beginning or end
	 * @see {@link skip} - Skip items from the beginning
	 * @see {@link forPage} - Paginate the collection
	 *
	 * @category Finding
	 */
	slice(offset: number, length?: number): Collection<T>;
	/**
	 * The `reverse` method reverses the order of the collection's items, preserving the
	 * original keys.
	 *
	 * @returns New collection with items in reverse order
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .reverse()
	 * // → [5, 4, 3, 2, 1]
	 *
	 * @see {@link sort} - Sort items
	 * @see {@link sortDesc} - Sort in descending order
	 * @see {@link shuffle} - Randomize order
	 *
	 * @category Sorting
	 */
	reverse(): Collection<T>;
	/**
	 * The `shuffle` method randomly shuffles the items in the collection.
	 *
	 * Uses the Fisher-Yates algorithm for unbiased shuffling.
	 *
	 * @returns New collection with items in random order
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .shuffle()
	 * // → [3, 1, 4, 5, 2] (random order)
	 *
	 * @see {@link random} - Get random item(s)
	 * @see {@link sort} - Sort items
	 * @see {@link reverse} - Reverse order
	 *
	 * @category Sorting
	 */
	shuffle(): Collection<T>;
	/**
	 * The `pad` method fills the array with the given value until the array reaches
	 * the specified size. This method behaves like PHP's `array_pad` function.
	 *
	 * To pad to the left, specify a negative size. No padding occurs if the absolute
	 * value of the given size is less than or equal to the length of the array.
	 *
	 * @param size - Target size (negative for left padding)
	 * @param value - Value to pad with
	 * @returns New padded collection
	 *
	 * @example Pad to the right:
	 * collect([1, 2, 3])
	 *     .pad(5, 0)
	 *     .all()
	 * // → [1, 2, 3, 0, 0]
	 *
	 * @example Pad to the left:
	 * collect([1, 2, 3])
	 *     .pad(-5, 0)
	 *     .all()
	 * // → [0, 0, 1, 2, 3]
	 *
	 * @example No padding needed:
	 * collect([1, 2, 3])
	 *     .pad(2, 0)
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link take} - Take items from start or end
	 * @see {@link splice} - Insert items at position
	 *
	 * @category Transforming
	 */
	pad(size: number, value: T): Collection<T>;
	/**
	 * The `zip` method merges together the values of the given array with the values
	 * of the original collection at their corresponding index.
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
	 * @example With different lengths, missing values are undefined:
	 * collect(['a', 'b'])
	 *     .zip([1, 2, 3])
	 *     .all()
	 * // → [['a', 1], ['b', 2], [undefined, 3]]
	 *
	 * @see {@link combine} - Use values as keys/values
	 *
	 * @category Combining
	 */
	zip<U>(...arrays: U[][]): Collection<Collection<T | U>>;
	/**
	 * The `contains` method determines whether the collection contains a given item.
	 *
	 * Uses loose equality (`==`) to match Laravel behavior. Note that JS differs from PHP:
	 * `0 == false`, `null == undefined`, `"" == 0`.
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
	 * @example You may pass a callback to check for a matching item:
	 * collect([
	 *   { name: 'Taylor', active: true },
	 *   { name: 'Abigail', active: false },
	 * ])
	 *   .contains(u => u.active)
	 * // → true
	 *
	 * @example You may also use key/value syntax:
	 * collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 * ])
	 *   .contains('role', 'admin')
	 * // → true
	 *
	 * @see {@link containsStrict} - strict equality (`===`)
	 * @see {@link doesntContain} - the inverse (true if not found)
	 *
	 * @category Filtering
	 */
	contains(
		keyOrCallback: T | string | ((value: T, key: string) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * The `containsStrict` method determines if the collection contains a given item
	 * using strict comparison (`===`).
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
	 * @example Strict comparison:
	 * collect([1, 2, 3])
	 *     .containsStrict('2')
	 * // → false (strict: 2 !== '2')
	 *
	 * @example With key/value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .containsStrict('id', 1)
	 * // → true
	 *
	 * @see {@link contains} - Loose equality
	 * @see {@link doesntContain} - Negation
	 *
	 * @category Checking
	 */
	containsStrict(keyOrValue: T | string | ((value: T, key: string) => boolean), value?: unknown): boolean;
	/**
	 * The `doesntContain` method determines if the collection does not contain a given item.
	 * This is the inverse of {@link contains}.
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
	 * @example Item exists:
	 * collect([1, 2, 3])
	 *     .doesntContain(2)
	 * // → false
	 *
	 * @example With key/value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .doesntContain('id', 3)
	 * // → true
	 *
	 * @see {@link contains} - Check if item exists
	 * @see {@link containsStrict} - Strict equality check
	 *
	 * @category Checking
	 */
	doesntContain(
		keyOrCallback: T | string | ((value: T, key: string) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * The `doesntContainStrict` method determines if the collection does not contain
	 * a given item using strict comparison.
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
	 * @see {@link doesntContain} - Loose comparison
	 * @see {@link containsStrict} - Inverse check
	 *
	 * @category Checking
	 */
	doesntContainStrict(keyOrValue: T | string | ((value: T, key: string) => boolean), value?: T): boolean;
	/**
	 * The `diff` method compares the collection against another array or collection
	 * based on its values. This method returns the values in the original collection
	 * that are not present in the given collection.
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
	 * @see {@link diffKeys} - Compare by keys
	 * @see {@link diffAssoc} - Compare by key and value
	 * @see {@link intersect} - Get values present in both
	 *
	 * @category Combining
	 */
	diff(items: Arrayable<T>): Collection<T, CK>;
	/**
	 * The `diffUsing` method compares the collection against another array or collection
	 * using a callback for comparison. The callback should return 0 when two values are
	 * considered equal.
	 *
	 * @param items - Array or collection to compare against
	 * @param callback - Comparison function returning 0 for equal values
	 * @returns New collection with values not matching via the callback
	 *
	 * @example Case-insensitive diff:
	 * collect(['Apple', 'Banana', 'Cherry'])
	 *     .diffUsing(['apple', 'cherry'], (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → ['Banana']
	 *
	 * @see {@link diff} - Compare using default equality
	 *
	 * @category Combining
	 */
	diffUsing(items: Arrayable<T>, callback: (a: T, b: T) => number): Collection<T, CK>;
	/**
	 * The `diffKeys` method compares the collection against another array or collection
	 * based on its keys. This method returns the key/value pairs in the original collection
	 * that are not present in the given collection.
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
	 * @see {@link diff} - Compare by values
	 * @see {@link diffAssoc} - Compare by key and value
	 *
	 * @category Combining
	 */
	diffKeys(items: Record<string, unknown> | CollectionParam): Collection<T, CK>;
	/**
	 * The `diffKeysUsing` method compares the collection against another array or collection
	 * based on its keys using a callback. The callback should return 0 when two keys are
	 * considered equal.
	 *
	 * @param items - Object or collection to compare keys against
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items whose keys don't match via the callback
	 *
	 * @example Case-insensitive key comparison:
	 * collect({ Name: 'Alice', AGE: 30 })
	 *     .diffKeysUsing({ name: '', age: 0 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → {} (all keys match case-insensitively)
	 *
	 * @see {@link diffKeys} - Compare keys using default equality
	 *
	 * @category Combining
	 */
	diffKeysUsing(
		items: Record<string, unknown> | CollectionParam,
		callback: (a: string, b: string) => number,
	): Collection<T, CK>;
	/**
	 * The `diffAssoc` method compares the collection against another array or collection
	 * based on its keys and values. This method returns the key/value pairs in the original
	 * collection that are not present in the given collection.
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
	 * @see {@link diff} - Compare by values only
	 * @see {@link diffKeys} - Compare by keys only
	 *
	 * @category Combining
	 */
	diffAssoc(items: Collectable<T>): Collection<T, CK>;
	/**
	 * The `diffAssocUsing` method compares the collection against another array or collection
	 * based on its keys and values, using a callback for key comparison. The callback should
	 * return 0 when two keys are considered equal.
	 *
	 * @param items - Object or collection to compare against
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items whose key/value pairs don't match
	 *
	 * @example Case-insensitive key comparison:
	 * collect({ Name: 'Alice', Age: 30 })
	 *     .diffAssocUsing({ name: 'Alice', age: 25 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → { Age: 30 } (Name matches, Age differs in value)
	 *
	 * @see {@link diffAssoc} - Compare using default key equality
	 * @see {@link diffUsing} - Compare values with a custom callback
	 *
	 * @category Combining
	 */
	diffAssocUsing(items: Collectable<T>, callback: (a: string, b: string) => number): Collection<T, CK>;
	/**
	 * The `intersect` method removes any values from the original collection that are not
	 * present in the given array or collection.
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
	 * @see {@link intersectByKeys} - Intersect by keys
	 * @see {@link diff} - Get values NOT in the other collection
	 *
	 * @category Combining
	 */
	intersect(items: Arrayable<T>): Collection<T, CK>;
	/**
	 * The `intersectUsing` method removes values not present in the given array or collection,
	 * using a callback for comparison. The callback should return 0 when two values are
	 * considered equal.
	 *
	 * @param items - Array or collection to intersect with
	 * @param callback - Comparison function returning 0 for equal values
	 * @returns New collection containing only items that match via the callback
	 *
	 * @example Case-insensitive intersection:
	 * collect(['Apple', 'Banana', 'Cherry'])
	 *     .intersectUsing(['apple', 'cherry'], (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → ['Apple', 'Cherry']
	 *
	 * @see {@link intersect} - Intersect using default equality
	 *
	 * @category Combining
	 */
	intersectUsing(items: Arrayable<T>, callback: (a: T, b: T) => number): Collection<T, CK>;
	/**
	 * The `intersectAssoc` method compares the collection against another array or collection,
	 * returning key/value pairs that are present in both. Unlike `intersect`, this method
	 * considers both keys and values when determining matches.
	 *
	 * @param items - Object or collection to intersect with
	 * @returns New collection containing items with matching key/value pairs
	 *
	 * @example Find matching key-value pairs:
	 * collect({ name: 'Alice', age: 30, city: 'NYC' })
	 *     .intersectAssoc({ name: 'Alice', age: 25, city: 'NYC' })
	 *     .all()
	 * // → { name: 'Alice', city: 'NYC' }
	 *
	 * @see {@link intersect} - Intersect by values only
	 * @see {@link intersectByKeys} - Intersect by keys only
	 * @see {@link intersectAssocUsing} - Intersect with a custom key callback
	 *
	 * @category Combining
	 */
	intersectAssoc(items: Collectable<T>): Collection<T, CK>;
	/**
	 * The `intersectAssocUsing` method compares the collection against another array or collection
	 * based on both keys and values, using a callback for key comparison. The callback should
	 * return 0 when two keys are considered equal.
	 *
	 * @param items - Object or collection to intersect with
	 * @param callback - Comparison function returning 0 for equal keys
	 * @returns New collection containing items with matching key/value pairs via the callback
	 *
	 * @example Case-insensitive key matching:
	 * collect({ Name: 'Alice', AGE: 30 })
	 *     .intersectAssocUsing({ name: 'Alice', age: 30 }, (a, b) =>
	 *         a.toLowerCase().localeCompare(b.toLowerCase())
	 *     )
	 *     .all()
	 * // → { Name: 'Alice', AGE: 30 }
	 *
	 * @see {@link intersectAssoc} - Intersect using default key equality
	 *
	 * @category Combining
	 */
	intersectAssocUsing(items: Collectable<T>, callback: (a: string, b: string) => number): Collection<T, CK>;
	/**
	 * The `intersectByKeys` method removes any keys from the original collection that are
	 * not present in the given array or collection.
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
	 * @see {@link intersect} - Intersect by values
	 * @see {@link diffKeys} - Get keys NOT in the other collection
	 *
	 * @category Combining
	 */
	intersectByKeys(items: Record<string, unknown> | CollectionParam): Collection<T, CK>;
	/**
	 * The `duplicates` method retrieves and returns duplicate values from the collection.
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
	 * @example With key:
	 * collect([
	 *   { email: 'alice@example.com', name: 'Alice' },
	 *   { email: 'bob@example.com', name: 'Bob' },
	 *   { email: 'alice@example.com', name: 'Alice 2' },
	 * ])
	 *   .duplicates('email')
	 *   .all()
	 * // → { '2': { email: 'alice@example.com', name: 'Alice 2' } }
	 *
	 * @see {@link duplicatesStrict} - Strict comparison
	 * @see {@link unique} - Get unique items
	 *
	 * @category Filtering
	 */
	duplicates(callback?: ValueRetriever<T, unknown>, strict?: boolean): Collection<T>;
	/**
	 * The `duplicatesStrict` method retrieves duplicate values from the collection using strict
	 * equality (`===`). Unlike `duplicates`, this method distinguishes between values like `1` and `'1'`.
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
	 * @example Strict comparison treats 1 and '1' as different:
	 * collect([1, '1', 1])
	 *     .duplicatesStrict()
	 *     .all()
	 * // → [1]
	 *
	 * @example Loose comparison treats 1 and '1' as equal:
	 * collect([1, '1', 1])
	 *     .duplicates()
	 *     .all()
	 * // → ['1', 1]
	 *
	 * @see {@link duplicates} - Loose equality comparison
	 * @see {@link unique} - Remove duplicates
	 *
	 * @category Filtering
	 */
	duplicatesStrict(callback?: ValueRetriever<T, unknown>): Collection<T>;
	/**
	 * The `median` method returns the median value of a given key.
	 * The median is the middle value when all values are sorted in order.
	 * For collections with an even number of items, it returns the average of the two middle values.
	 *
	 * @param key - Property key to extract values from (optional for numeric arrays)
	 * @returns The median value, or null if the collection is empty
	 *
	 * @example
	 * collect([1, 3, 3, 6, 7, 8, 9])
	 *     .median()
	 * // → 6
	 *
	 * @example With even count (average of middle two):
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
	 * @see {@link avg} - Get the mean (average)
	 * @see {@link mode} - Get most frequent value
	 *
	 * @category Aggregating
	 */
	median(key?: string): number | null;
	/**
	 * The `mode` method returns the mode value of a given key.
	 * The mode is the value that appears most often. If multiple values appear
	 * with the same frequency, all of them are returned.
	 *
	 * @param key - Property key to extract values from (optional for numeric arrays)
	 * @returns Array of mode values, or null if the collection is empty
	 *
	 * @example
	 * collect([1, 2, 2, 3, 3, 3, 4])
	 *     .mode()
	 * // → [3]
	 *
	 * @example Multiple modes:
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
	 * @see {@link median} - Get the middle value
	 * @see {@link avg} - Get the mean (average)
	 *
	 * @category Aggregating
	 */
	mode(key?: string): T[] | null;
	/**
	 * The `countBy` method counts the occurrences of values in the collection.
	 * By default it counts by the value itself, but you can pass a callback or
	 * property key to count by a derived grouping key.
	 *
	 * @example
	 * collect([1, 2, 2, 3])
	 *     .countBy()
	 * // → {'1': 1, '2': 2, '3': 1}
	 *
	 * @example To count by email domain:
	 * collect(['alice@gmail.com', 'bob@yahoo.com', 'carlos@gmail.com'])
	 *     .countBy(email => email.split('@')[1])
	 * // → {'gmail.com': 2, 'yahoo.com': 1}
	 *
	 * @see {@link groupBy} - Group items instead of counting them
	 * @see {@link count} - Get total item count
	 *
	 * @category Grouping
	 */
	countBy(countBy?: ValueRetriever<T, string>): Collection<number, 'assoc'>;
	/**
	 * Sum all items, or a specific key/callback result.
	 *
	 * @param keyOrCallback - Property key or callback returning number to sum
	 * @returns Sum of values, or 0 if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .sum()
	 * // → 6
	 *
	 * @example To sum a property:
	 * collect([
	 *   { id: 1, total: 100 },
	 *   { id: 2, total: 50 },
	 * ])
	 *   .sum('total')
	 * // → 150
	 *
	 * @see {@link avg} - Calculate average instead
	 * @see {@link min} - Get minimum value
	 * @see {@link max} - Get maximum value
	 * @see {@link count} - Count items instead
	 *
	 * @category Aggregating
	 */
	sum(keyOrCallback?: ValueRetriever<T, number>): number;
	/**
	 * The `avg` method returns the average value of a given key.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Average value, or null if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .avg()
	 * // → 2
	 *
	 * @example By property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .avg('price')
	 * // → 150
	 *
	 * @see {@link sum} - Get total instead of average
	 * @see {@link min} - Get minimum value
	 * @see {@link max} - Get maximum value
	 * @see {@link median} - Get median value
	 *
	 * @category Aggregating
	 */
	avg(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * The `average` method returns the average value of a given key.
	 * This is an alias for the {@link avg} method.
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
	 * @see {@link avg} - Primary method
	 * @see {@link sum} - Sum all values
	 * @see {@link median} - Get median value
	 *
	 * @category Aggregating
	 */
	average(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * The `min` method returns the minimum value of a given key.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Minimum value, or null if collection is empty
	 *
	 * @example
	 * collect([3, 1, 2])
	 *     .min()
	 * // → 1
	 *
	 * @example By property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .min('price')
	 * // → 100
	 *
	 * @see {@link max} - Get maximum value
	 * @see {@link avg} - Get average value
	 *
	 * @category Aggregating
	 */
	min(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * The `max` method returns the maximum value of a given key.
	 *
	 * @param keyOrCallback - Property key or callback returning number
	 * @returns Maximum value, or null if collection is empty
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .max()
	 * // → 3
	 *
	 * @example By property:
	 * collect([
	 *   { name: 'Desk', price: 200 },
	 *   { name: 'Chair', price: 100 },
	 * ])
	 *   .max('price')
	 * // → 200
	 *
	 * @see {@link min} - Get minimum value
	 * @see {@link avg} - Get average value
	 *
	 * @category Aggregating
	 */
	max(keyOrCallback?: ValueRetriever<T, number>): number | null;
	/**
	 * The `percentage` method may be used to quickly determine the percentage of
	 * items in the collection that pass a given truth test.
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
	 * @example With objects:
	 * collect([
	 *   { product: 'Desk', active: true },
	 *   { product: 'Chair', active: true },
	 *   { product: 'Lamp', active: false },
	 * ])
	 *   .percentage(item => item.active)
	 * // → 66.67
	 *
	 * @example Custom precision:
	 * collect([1, 2, 3, 4, 5])
	 *     .percentage(n => n > 3, 0)
	 * // → 40
	 *
	 * @see {@link count} - Count items
	 * @see {@link filter} - Filter matching items
	 *
	 * @category Aggregating
	 */
	percentage(callback: (value: T, key: CollectionKey<CK>) => boolean, precision?: number): number | null;
	/**
	 * The `merge` method merges the given array or collection with the original collection.
	 * If a string key in the given items matches a string key in the original collection,
	 * the given item's value will overwrite the value in the original collection.
	 *
	 * @param items - Array or collection to merge into this collection
	 * @returns New collection with merged items
	 *
	 * @example To merge objects:
	 * collect({ name: 'Alice', age: 25 })
	 *     .merge({ age: 30, city: 'NYC' })
	 * // → { name: 'Alice', age: 30, city: 'NYC' }
	 *
	 * @example For arrays, items are appended:
	 * collect([1, 2])
	 *     .merge([3, 4])
	 * // → [1, 2, 3, 4]
	 *
	 * @see {@link union} - keeping original values for duplicate keys
	 * @see {@link mergeRecursive} - Merge nested objects recursively
	 * @see {@link concat} - always appending without key consideration
	 *
	 * @category Combining
	 */
	merge(items: Collectable<T>): Collection<T, CK>;
	/**
	 * The `mergeRecursive` method merges the given array or collection recursively with
	 * the original collection. If a string key in the given items matches a string key
	 * in the original collection, then the values for these keys are merged together
	 * into an array, and this is done recursively.
	 *
	 * @param items - Object or collection to merge recursively
	 * @returns New collection with deeply merged values
	 *
	 * @example Deep merge of settings:
	 * collect({ user: { name: 'Alice', settings: { theme: 'dark' } } })
	 *     .mergeRecursive({ user: { settings: { language: 'en' } } })
	 *     .all()
	 * // → { user: { name: 'Alice', settings: { theme: 'dark', language: 'en' } } }
	 *
	 * @example Merging nested objects:
	 * collect({ a: { b: 1 } })
	 *     .mergeRecursive({ a: { c: 2 } })
	 *     .all()
	 * // → { a: { b: 1, c: 2 } }
	 *
	 * @see {@link merge} - Shallow merge (overwrites nested objects)
	 * @see {@link replaceRecursive} - Similar but overwrites instead of merging arrays
	 *
	 * @category Combining
	 */
	mergeRecursive(items: Record<string, unknown> | CollectionParam): Collection<unknown, CK>;
	/**
	 * The `union` method adds the given array to the collection. If the given array
	 * contains keys that are already in the original collection, the original
	 * collection's values will be preferred.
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
	 * @see {@link merge} - Overwrites existing keys
	 * @see {@link combine} - Use values as keys
	 *
	 * @category Combining
	 */
	union(items: Collectable<T>): Collection<T, CK>;
	/**
	 * The `combine` method combines the values of the collection, as keys, with the
	 * values of another array or collection.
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
	 * @example With more keys than values:
	 * collect(['a', 'b', 'c'])
	 *     .combine([1, 2])
	 *     .all()
	 * // → { a: 1, b: 2, c: undefined }
	 *
	 * @see {@link zip} - Merge collections element-by-element
	 * @see {@link mapWithKeys} - Create key/value pairs from callback
	 *
	 * @category Combining
	 */
	combine<U>(values: Arrayable<U>): Collection<U, 'assoc'>;
	/**
	 * The `crossJoin` method cross joins the collection's values among the given
	 * arrays or collections, returning a Cartesian product with all possible permutations.
	 *
	 * @param lists - Arrays or collections to cross join with
	 * @returns Collection of arrays representing all combinations
	 *
	 * @example Two-way cross join:
	 * collect(['S', 'M', 'L'])
	 *     .crossJoin(['red', 'blue'])
	 *     .all()
	 * // → [
	 * //   ['S', 'red'], ['S', 'blue'],
	 * //   ['M', 'red'], ['M', 'blue'],
	 * //   ['L', 'red'], ['L', 'blue']
	 * // ]
	 *
	 * @example Three-way cross join:
	 * collect([1, 2])
	 *     .crossJoin(['a', 'b'], [true, false])
	 *     .all()
	 * // → [[1, 'a', true], [1, 'a', false], [1, 'b', true], ...]
	 *
	 * @see {@link zip} - Pair by index instead of creating all combinations
	 *
	 * @category Combining
	 */
	crossJoin<U>(...lists: Arrayable<U>[]): Collection<(T | U)[]>;
	/**
	 * The `concat` method appends the given array or collection's values onto the end
	 * of another collection. Unlike `merge`, this method does not consider keys and
	 * simply appends all values to the end.
	 *
	 * @param source - Array or collection to concatenate
	 * @returns New collection with values appended
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .concat([4, 5, 6])
	 * // → [1, 2, 3, 4, 5, 6]
	 *
	 * @example You may chain multiple concatenations:
	 * collect(['a'])
	 *     .concat(['b', 'c'])
	 *     .concat(['d'])
	 * // → ['a', 'b', 'c', 'd']
	 *
	 * @see {@link merge} - Merge with key consideration
	 * @see {@link push} - Append single items (mutates collection)
	 *
	 * @category Combining
	 */
	concat(source: Arrayable<T>): Collection<T>;
	/**
	 * The `put` method sets the given key and value in the this.
	 * This method modifies the collection in place.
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
	 * @example Update existing key:
	 * collect({ name: 'Taylor', age: 25 })
	 *     .put('age', 26)
	 *     .all()
	 * // → { name: 'Taylor', age: 26 }
	 *
	 * @see {@link push} - Append to end of array
	 * @see {@link prepend} - Add to beginning
	 * @see {@link get} - Retrieve value by key
	 *
	 * @category Transforming
	 */
	put(key: string | number, value: T): this;
	/**
	 * The `pull` method removes and returns an item from the collection by its key.
	 * This method modifies the collection in place.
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
	 * @example With default value:
	 * const collection = collect({ name: 'Taylor' })
	 * collection.pull('age', 25)
	 * // → 25
	 *
	 * @see {@link get} - Get without removing
	 * @see {@link forget} - Remove without returning
	 * @see {@link pop} - Remove last item
	 *
	 * @category Finding
	 */
	pull(key: string | number): T | undefined;
	pull<D>(key: string | number, defaultValue: D | (() => D)): T | D;
	/**
	 * The `push` method appends an item to the end of the this.
	 * This method modifies the collection in place.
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
	 * @example Multiple values:
	 * collect([1, 2])
	 *     .push(3, 4, 5)
	 *     .all()
	 * // → [1, 2, 3, 4, 5]
	 *
	 * @see {@link prepend} - Add to beginning
	 * @see {@link put} - Set by key
	 * @see {@link pop} - Remove from end
	 *
	 * @category Transforming
	 */
	push(...values: T[]): this;
	/**
	 * The `prepend` method adds an item to the beginning of the this.
	 * This method modifies the collection in place.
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
	 * @example With key:
	 * collect({ b: 2, c: 3 })
	 *     .prepend(1, 'a')
	 *     .all()
	 * // → { a: 1, b: 2, c: 3 }
	 *
	 * @see {@link push} - Add to end
	 * @see {@link shift} - Remove from beginning
	 *
	 * @category Transforming
	 */
	prepend(value: T, key?: string | number): this;
	/**
	 * The `unshift` method adds one or more items to the beginning of the collection.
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
	 * @see {@link prepend} - Add single item to beginning
	 * @see {@link push} - Add to end
	 *
	 * @category Transforming
	 */
	unshift(...values: T[]): this;
	/**
	 * The `pop` method removes and returns the last item from the collection.
	 * This method modifies the collection in place.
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
	 * @example Pop multiple items:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.pop(2)
	 * // → [4, 5]
	 * collection.all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link push} - Add to end
	 * @see {@link shift} - Remove from beginning
	 * @see {@link last} - Get last without removing
	 *
	 * @category Transforming
	 */
	pop(): T | null;
	pop(count: 1): T | null;
	pop(count: number): Collection<T>;
	/**
	 * The `shift` method removes and returns the first item from the collection.
	 * This method modifies the collection in place.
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
	 * @example Shift multiple items:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.shift(2)
	 * // → [1, 2]
	 * collection.all()
	 * // → [3, 4, 5]
	 *
	 * @see {@link prepend} - Add to beginning
	 * @see {@link pop} - Remove from end
	 * @see {@link first} - Get first without removing
	 *
	 * @category Transforming
	 */
	shift(): T | null;
	shift(count: 1): T | null;
	shift(count: number): Collection<T>;
	/**
	 * The `add` method appends an item to the end of the collection.
	 * This is an alias for {@link push}.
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
	 * @see {@link push} - Add to end
	 * @see {@link prepend} - Add to beginning
	 * @see {@link put} - Set by key
	 *
	 * @category Transforming
	 */
	add(item: T): this;
	/**
	 * The `forget` method removes an item from the collection by its key.
	 * This method modifies the collection in place. Unlike `except`, this method
	 * modifies the collection directly.
	 *
	 * @param keys - Key or array of keys to remove
	 * @returns The collection (for chaining)
	 *
	 * @example Remove a single key:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .forget('b')
	 *     .all()
	 * // → { a: 1, c: 3 }
	 *
	 * @example Remove multiple keys:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .forget(['a', 'c'])
	 *     .all()
	 * // → { b: 2 }
	 *
	 * @see {@link except} - Return new collection without keys (immutable)
	 * @see {@link pull} - Remove and return value
	 * @see {@link only} - Keep only specified keys
	 *
	 * @category Transforming
	 */
	forget(keys: string | number | (string | number)[]): this;
	/**
	 * The `except` method returns all items in the collection except for those with the specified keys.
	 *
	 * @param keys - Keys to exclude from the result
	 * @returns New collection without the specified keys
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .except(['a', 'c'])
	 * // → Collection { b: 2 }
	 *
	 * @see {@link only} - Include only specified keys
	 * @see {@link filter} - Filter by custom callback
	 *
	 * @category Filtering
	 */
	except(keys: (string | number)[] | Collection<string | number> | null): Collection<T>;
	/**
	 * The `only` method returns the items in the collection with the specified keys.
	 *
	 * @param keys - Keys to include in the result
	 * @returns New collection with only the specified keys
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .only(['a', 'c'])
	 * // → Collection { a: 1, c: 3 }
	 *
	 * @see {@link except} - Exclude specified keys
	 * @see {@link select} - Pick specific properties from each item
	 *
	 * @category Filtering
	 */
	only(keys: (string | number)[] | Collection<string | number> | null): Collection<T>;
	/**
	 * The `select` method selects the given keys from the collection, similar to
	 * an SQL SELECT statement.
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
	 * @see {@link only} - Select keys from the collection itself
	 * @see {@link pluck} - Extract single key values
	 *
	 * @category Transforming
	 */
	select(keys: (string | number)[] | Collection<string | number, CollectionKind> | null): Collection<Partial<T>, CK>;
	/**
	 * The `has` method determines if one or more keys exist in the collection.
	 * When checking multiple keys, all must exist for the method to return true.
	 *
	 * @param keys - Key or array of keys to check
	 * @returns True if all keys exist
	 *
	 * @example Single key:
	 * collect({ name: 'Taylor', age: 25 })
	 *     .has('name')
	 * // → true
	 *
	 * @example Multiple keys (all must exist):
	 * collect({ name: 'Taylor', age: 25 })
	 *     .has(['name', 'age'])
	 * // → true
	 *
	 * @example Missing key:
	 * collect({ name: 'Taylor' })
	 *     .has('age')
	 * // → false
	 *
	 * @example With dot notation:
	 * collect({ user: { name: 'Taylor' } })
	 *     .has('user.name')
	 * // → true
	 *
	 * @see {@link hasAny} - True if ANY key exists
	 * @see {@link get} - Get value at key
	 * @see {@link contains} - Check if value exists
	 *
	 * @category Checking
	 */
	has(key: string | number | (string | number)[]): boolean;
	/**
	 * The `hasAny` method determines if any of the given keys exist in the collection.
	 * Returns true if at least one key exists.
	 *
	 * @param keys - Array of keys to check
	 * @returns True if any key exists
	 *
	 * @example
	 * collect({ name: 'Taylor', age: 25 })
	 *     .hasAny(['name', 'email'])
	 * // → true (name exists)
	 *
	 * @example None exist:
	 * collect({ name: 'Taylor' })
	 *     .hasAny(['age', 'email'])
	 * // → false
	 *
	 * @see {@link has} - True only if ALL keys exist
	 * @see {@link contains} - Check if value exists
	 *
	 * @category Checking
	 */
	hasAny(key: string | number | (string | number)[]): boolean;
	/**
	 * Group items by a key or callback result.
	 *
	 * @param groupBy - Property key or callback returning group key(s)
	 * @param preserveKeys - Keep original keys within groups
	 * @returns Collection of Collections, keyed by group
	 *
	 * @example By property:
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
	 * @example You may also pass a callback:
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
	 * @see {@link keyBy} - Similar but keeps only the last item per key
	 * @see {@link partition} - Split into two groups by condition
	 * @see {@link chunk} - Split into groups of fixed size
	 * @see {@link countBy} - Count items per group instead of collecting
	 *
	 * @category Grouping
	 */
	groupBy(groupBy: ValueRetriever<T, string | string[]>, preserveKeys?: boolean): Collection<Collection<T>, 'assoc'>;
	/**
	 * Key the collection by a field or callback result.
	 *
	 * If multiple items have the same key, only the last one is kept.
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
	 * @see {@link groupBy} - Similar but keeps all items per key
	 * @see {@link mapWithKeys} - Transform and key in one step
	 *
	 * @category Grouping
	 */
	keyBy(keyBy: ValueRetriever<T, string>): Collection<T, 'assoc'>;
	/**
	 * Split the collection into two groups: items passing the test and items failing.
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
	 * @example You may also use key/value syntax:
	 * const [admins, others] = collect([
	 *   { name: 'Taylor', role: 'admin' },
	 *   { name: 'Abigail', role: 'editor' },
	 * ]).partition('role', 'admin')
	 * // admins → [{ name: 'Taylor', role: 'admin' }]
	 * // others → [{ name: 'Abigail', role: 'editor' }]
	 *
	 * @see {@link groupBy} - Split into multiple groups
	 * @see {@link filter} - Keep only passing items
	 *
	 * @category Grouping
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
	 * The `search` method searches the collection for the given value and returns
	 * its key if found. If the item is not found, `false` is returned.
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
	 * @example Not found:
	 * collect([2, 4, 6, 8])
	 *     .search(5)
	 * // → false
	 *
	 * @example With callback:
	 * collect([
	 *   { name: 'Taylor', age: 25 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .search(user => user.name === 'Abigail')
	 * // → 1
	 *
	 * @see {@link contains} - Check if value exists
	 * @see {@link firstWhere} - Get first matching item
	 *
	 * @category Finding
	 */
	search(value: T | ((value: T, key: CollectionKey<CK>) => boolean), strict?: boolean): CollectionKey<CK> | false;
	/**
	 * The `before` method returns the item before the given item.
	 * Returns null if the item is not found or is the first item.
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
	 * @example With callback:
	 * collect([
	 *   { id: 1, name: 'Alice' },
	 *   { id: 2, name: 'Bob' },
	 *   { id: 3, name: 'Carol' },
	 * ])
	 *   .before(item => item.name === 'Bob')
	 * // → { id: 1, name: 'Alice' }
	 *
	 * @example First item returns null:
	 * collect([1, 2, 3])
	 *     .before(1)
	 * // → null
	 *
	 * @see {@link after} - Get the item after
	 * @see {@link search} - Find item's key
	 *
	 * @category Finding
	 */
	before(value: T | ((value: T, key: string) => boolean), strict?: boolean): T | null;
	/**
	 * The `after` method returns the item after the given item.
	 * Returns null if the item is not found or is the last item.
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
	 * @example With callback:
	 * collect([
	 *   { id: 1, name: 'Alice' },
	 *   { id: 2, name: 'Bob' },
	 *   { id: 3, name: 'Carol' },
	 * ])
	 *   .after(item => item.name === 'Bob')
	 * // → { id: 3, name: 'Carol' }
	 *
	 * @example Last item returns null:
	 * collect([1, 2, 3])
	 *     .after(3)
	 * // → null
	 *
	 * @see {@link before} - Get the item before
	 * @see {@link search} - Find item's key
	 *
	 * @category Finding
	 */
	after(value: T | ((value: T, key: string) => boolean), strict?: boolean): T | null;
	/**
	 * The `sort` method sorts the collection. The sorted collection keeps the original
	 * array keys for associative collections, but resets numeric keys for array collections.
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
	 * @example With custom comparator:
	 * collect(['banana', 'apple', 'cherry'])
	 *     .sort((a, b) => a.length - b.length)
	 *     .all()
	 * // → ['apple', 'banana', 'cherry']
	 *
	 * @example Descending order:
	 * collect([1, 2, 3])
	 *     .sort((a, b) => b - a)
	 *     .all()
	 * // → [3, 2, 1]
	 *
	 * @see {@link sortDesc} - Sort in descending order
	 * @see {@link sortBy} - Sort by a key or callback
	 * @see {@link sortKeys} - Sort by keys
	 *
	 * @category Sorting
	 */
	sort(callback?: ((a: T, b: T) => number) | number): Collection<T>;
	/**
	 * The `sortDesc` method sorts the collection in descending order.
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
	 * @see {@link sort} - Sort in ascending order
	 * @see {@link sortByDesc} - Sort by key in descending order
	 *
	 * @category Sorting
	 */
	sortDesc(_options?: number): Collection<T>;
	/**
	 * The `sortBy` method sorts the collection by the given key.
	 *
	 * The sorted collection keeps the original array keys, so in the following example
	 * we will use the `values` method to reset the keys to consecutively numbered indexes.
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
	 * @example You may also pass a callback:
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
	 * @see {@link sortByDesc} - Sort in descending order
	 * @see {@link sort} - Sort with custom comparator
	 * @see {@link sortKeys} - Sort by keys instead of values
	 * @see {@link reverse} - Reverse the order
	 *
	 * @category Sorting
	 */
	sortBy(callback: ValueRetriever<T, unknown>, _options?: number, descending?: boolean): Collection<T>;
	/**
	 * The `sortByDesc` method sorts the collection in the opposite order as the `sortBy` method.
	 *
	 * This method has the same signature as `sortBy`, but will sort in descending order.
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
	 * @example You may also pass a callback:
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
	 * @see {@link sortBy} - Sort in ascending order
	 * @see {@link sortDesc} - Sort simple values descending
	 *
	 * @category Sorting
	 */
	sortByDesc(callback: ValueRetriever<T, unknown>, options?: number): Collection<T>;
	/**
	 * The `sortKeys` method sorts the collection by its keys.
	 *
	 * @returns New collection sorted by keys
	 *
	 * @example
	 * collect({ b: 2, a: 1, c: 3 })
	 *     .sortKeys()
	 *     .all()
	 * // → { a: 1, b: 2, c: 3 }
	 *
	 * @see {@link sortKeysDesc} - Sort keys in descending order
	 * @see {@link sort} - Sort by values
	 *
	 * @category Sorting
	 */
	sortKeys(_options?: number, descending?: boolean): Collection<T>;
	/**
	 * The `sortKeysDesc` method sorts the collection by its keys in descending order.
	 *
	 * @returns New collection sorted by keys (descending)
	 *
	 * @example
	 * collect({ a: 1, c: 3, b: 2 })
	 *     .sortKeysDesc()
	 *     .all()
	 * // → { c: 3, b: 2, a: 1 }
	 *
	 * @see {@link sortKeys} - Sort keys in ascending order
	 * @see {@link sortDesc} - Sort values in descending order
	 *
	 * @category Sorting
	 */
	sortKeysDesc(options?: number): Collection<T>;
	/**
	 * The `sortKeysUsing` method sorts the collection by its keys using a callback.
	 * The callback should return a negative, zero, or positive integer based on comparison.
	 *
	 * @param callback - Comparison function for keys
	 * @returns New collection sorted by keys using the callback
	 *
	 * @example Numeric string sorting:
	 * collect({ '10': 'ten', '2': 'two', '1': 'one' })
	 *     .sortKeysUsing((a, b) => a.localeCompare(b, undefined, { numeric: true }))
	 *     .all()
	 * // → { '1': 'one', '2': 'two', '10': 'ten' }
	 *
	 * @example Case-insensitive sorting:
	 * collect({ B: 2, a: 1, C: 3 })
	 *     .sortKeysUsing((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
	 *     .all()
	 * // → { a: 1, B: 2, C: 3 }
	 *
	 * @see {@link sortKeys} - Sort keys with default comparison
	 * @see {@link sortKeysDesc} - Sort keys in descending order
	 *
	 * @category Sorting
	 */
	sortKeysUsing(callback: (a: string, b: string) => number): Collection<T>;
	/**
	 * The `skip` method returns a new collection without the first N items.
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .skip(2)
	 * // → [3, 4, 5]
	 *
	 * @see {@link take} - Take the first N items
	 * @see {@link slice} - Skip and take in one call
	 * @see {@link skipUntil} - Skip until a condition is met
	 * @see {@link skipWhile} - Skip while a condition is true
	 *
	 * @category Filtering
	 */
	skip(count: number): Collection<T>;
	/**
	 * The `skipUntil` method skips items until the given callback returns true,
	 * then returns the remaining items.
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
	 * @example With callback:
	 * collect([1, 2, 3, 4])
	 *     .skipUntil(item => item >= 3)
	 *     .all()
	 * // → [3, 4]
	 *
	 * @see {@link skipWhile} - Skip while condition is true
	 * @see {@link takeUntil} - Take until condition
	 * @see {@link skip} - Skip fixed number
	 *
	 * @category Filtering
	 */
	skipUntil(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * The `skipWhile` method skips items while the given callback returns true,
	 * then returns the remaining items.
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
	 * @see {@link skipUntil} - Skip until condition is true
	 * @see {@link takeWhile} - Take while condition
	 * @see {@link skip} - Skip fixed number
	 *
	 * @category Filtering
	 */
	skipWhile(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * The `take` method returns a new collection with the specified number of
	 * items. You may pass a negative integer to take that many items from the
	 * end of the collection.
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .take(3)
	 * // → [1, 2, 3]
	 *
	 * @example With negative values, it takes from the end:
	 * collect([1, 2, 3, 4, 5])
	 *     .take(-2)
	 * // → [4, 5]
	 *
	 * @see {@link skip} - Skip the first N items
	 * @see {@link slice} - Skip and take in one call
	 * @see {@link first} - Get just the first item
	 * @see {@link takeUntil} - Take until a condition is met
	 * @see {@link takeWhile} - Take while a condition is true
	 *
	 * @category Filtering
	 */
	take(limit: number): Collection<T>;
	/**
	 * The `takeUntil` method returns items until the given callback returns true.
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
	 * @example With callback:
	 * collect([1, 2, 3, 4])
	 *     .takeUntil(item => item >= 3)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @see {@link takeWhile} - Take while condition is true
	 * @see {@link skipUntil} - Skip until condition
	 * @see {@link take} - Take fixed number
	 *
	 * @category Filtering
	 */
	takeUntil(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * The `takeWhile` method returns items while the given callback returns true.
	 * Once the callback returns false, it stops.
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
	 * @see {@link takeUntil} - Take until condition is true
	 * @see {@link skipWhile} - Skip while condition
	 * @see {@link take} - Take fixed number
	 *
	 * @category Filtering
	 */
	takeWhile(value: T | ((value: T, key: string) => boolean)): Collection<T>;
	/**
	 * The `implode` method joins items in a collection.
	 *
	 * Its arguments depend on the type of items in the collection. If the collection contains
	 * arrays or objects, pass the key of the attribute you wish to join, and the "glue" string.
	 * For simple values, pass just the glue string.
	 *
	 * @param value - Property key, callback, or glue string (for simple arrays)
	 * @param glue - String to join items with (when first arg is key/callback)
	 * @returns Joined string
	 *
	 * @example For a simple array:
	 * collect([1, 2, 3, 4, 5])
	 *     .implode('-')
	 * // → '1-2-3-4-5'
	 *
	 * @example By property:
	 * collect([
	 *   { name: 'Desk' },
	 *   { name: 'Chair' },
	 *   { name: 'Bookcase' },
	 * ])
	 *   .implode('name', ', ')
	 * // → 'Desk, Chair, Bookcase'
	 *
	 * @example You may also pass a callback:
	 * collect([
	 *   { name: 'Desk' },
	 *   { name: 'Chair' },
	 * ])
	 *   .implode(p => p.name.toUpperCase(), ', ')
	 * // → 'DESK, CHAIR'
	 *
	 * @see {@link join} - Join with a final separator
	 * @see {@link toString} - Convert to comma-separated string
	 *
	 * @category Aggregating
	 */
	implode(value: string | ((value: T, key: CollectionKey<CK>) => unknown), glue?: string): string;
	/**
	 * The `join` method joins the collection's values with a string.
	 *
	 * Using its second argument, you may also specify how the final element should be appended,
	 * which is useful for natural-language formatting like "and" or "or".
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
	 * @example You may specify a final glue:
	 * collect(['a', 'b', 'c'])
	 *     .join(', ', ', and ')
	 * // → 'a, b, and c'
	 *
	 * @example For Oxford comma style:
	 * collect(['Taylor', 'Abigail', 'Dayle'])
	 *     .join(', ', ', and ')
	 * // → 'Taylor, Abigail, and Dayle'
	 *
	 * @see {@link implode} - Join by property or callback
	 * @see {@link toString} - Convert to comma-separated string
	 *
	 * @category Aggregating
	 */
	join(glue: string, finalGlue?: string): string;
	/**
	 * The `toString` method returns the collection as a string representation.
	 * For arrays, items are joined with commas. For objects, returns JSON.
	 *
	 * @returns String representation
	 *
	 * @example With array:
	 * collect([1, 2, 3])
	 *     .toString()
	 * // → '1,2,3'
	 *
	 * @example With object:
	 * collect({ a: 1, b: 2 })
	 *     .toString()
	 * // → '{"a":1,"b":2}'
	 *
	 * @see {@link join} - Join with custom separator
	 * @see {@link toJson} - JSON serialization
	 *
	 * @category Finding
	 */
	toString(): string;
	/**
	 * The `containsOneItem` method returns `true` if the collection contains exactly one item.
	 *
	 * @returns True if collection has exactly one item
	 *
	 * @example
	 * collect([1])
	 *     .containsOneItem()
	 * // → true
	 *
	 * @example Multiple items:
	 * collect([1, 2])
	 *     .containsOneItem()
	 * // → false
	 *
	 * @example Empty:
	 * collect([])
	 *     .containsOneItem()
	 * // → false
	 *
	 * @see {@link count} - Get number of items
	 * @see {@link isEmpty} - Check if empty
	 *
	 * @category Checking
	 */
	containsOneItem(callback?: (value: T, key: CollectionKey<CK>) => boolean): boolean;
	/**
	 * The `hasMany` method determines if multiple items exist in the collection
	 * that match the given criteria.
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
	 * @example With callback:
	 * collect([1, 2, 3, 4, 5])
	 *     .hasMany(n => n > 3)
	 * // → true (4 and 5)
	 *
	 * @example With key/value:
	 * collect([
	 *   { role: 'admin' },
	 *   { role: 'user' },
	 *   { role: 'user' },
	 * ])
	 *   .hasMany('role', 'user')
	 * // → true
	 *
	 * @see {@link hasSole} - Check for exactly one
	 * @see {@link count} - Get exact count
	 *
	 * @category Checking
	 */
	hasMany(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * The `hasSole` method determines if exactly one item exists in the collection
	 * that matches the given criteria.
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
	 * @example With callback:
	 * collect([1, 2, 3, 4, 5])
	 *     .hasSole(n => n > 4)
	 * // → true (only 5)
	 *
	 * @example With key/value:
	 * collect([
	 *   { role: 'admin' },
	 *   { role: 'user' },
	 *   { role: 'user' },
	 * ])
	 *   .hasSole('role', 'admin')
	 * // → true
	 *
	 * @see {@link sole} - Get the sole item (throws if not exactly one)
	 * @see {@link hasMany} - Check for more than one
	 *
	 * @category Checking
	 */
	hasSole(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): boolean;
	/**
	 * The `sole` method returns the first element in the collection that passes
	 * a given truth test, but only if exactly one element matches. If no elements
	 * match or more than one element matches, an exception is thrown.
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
	 * @example Throws on multiple matches:
	 * collect([1, 2, 2, 3])
	 *     .sole(n => n === 2)
	 * // throws MultipleItemsFoundException
	 *
	 * @example With key/value:
	 * collect([{ id: 1 }, { id: 2 }])
	 *     .sole('id', 1)
	 * // → { id: 1 }
	 *
	 * @see {@link first} - Get first without uniqueness check
	 * @see {@link firstOrFail} - Get first, throw if empty
	 *
	 * @category Finding
	 */
	sole<S extends T>(callback: (value: T, key: CollectionKey<CK>) => value is S): S;
	sole(
		keyOrCallback?: string | ((value: T, key: CollectionKey<CK>) => boolean),
		operator?: unknown,
		value?: unknown,
	): T;
	/**
	 * The `firstOrFail` method returns the first element in the collection, or throws
	 * an exception if the collection is empty.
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
	 * @example With callback:
	 * collect([1, 2, 3])
	 *     .firstOrFail(n => n > 1)
	 * // → 2
	 *
	 * @example Empty collection throws:
	 * collect([])
	 *     .firstOrFail()
	 * // throws ItemNotFoundException
	 *
	 * @see {@link first} - Returns undefined instead of throwing
	 * @see {@link sole} - Requires exactly one match
	 *
	 * @category Finding
	 */
	firstOrFail<S extends T>(callback: (value: T, key: string) => value is S): S;
	firstOrFail(keyOrCallback?: string | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): T;
	/**
	 * Extract values at a given path from each item.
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
	 * @example You may also specify custom keys:
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .pluck('name', 'id')
	 * // → { 1: 'Taylor', 2: 'Abigail' }
	 *
	 * @see {@link map} - Transform items with full callback control
	 * @see {@link value} - Get first item's value at path
	 *
	 * @category Transforming
	 */
	pluck<P extends Path<T>>(path: P): Collection<PathValue<T, P>, CK>;
	pluck<P extends Path<T>, K extends Path<T>>(path: P, key: K): Collection<PathValue<T, P>, 'assoc'>;
	/**
	 * The `transform` method iterates over the collection and calls the given callback
	 * with each item in the collection. The items in the collection will be replaced
	 * by the values returned by the callback. Unlike `map`, this method modifies the
	 * collection in place.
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
	 * @example You may chain after transform:
	 * collect({ price: 100, tax: 10 })
	 *     .transform((v, k) => k === 'price' ? v * 2 : v)
	 *     .sum()
	 * // → 210
	 *
	 * @example Transform object values:
	 * const collection = collect({ a: 1, b: 2 })
	 * collection.transform(v => v * 10)
	 * collection.all()
	 * // → { a: 10, b: 20 }
	 *
	 * @see {@link map} - Transform without mutation (returns new collection)
	 * @see {@link each} - Iterate without transforming
	 *
	 * @category Transforming
	 */
	transform(callback: (value: T, key: string) => T): this;
	/**
	 * The `nth` method returns every n-th element of the collection.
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
	 * @example With offset:
	 * collect([1, 2, 3, 4, 5, 6])
	 *     .nth(2, 1)
	 *     .all()
	 * // → [2, 4, 6]
	 *
	 * @see {@link filter} - Filter with custom callback
	 * @see {@link take} - Take first n items
	 *
	 * @category Finding
	 */
	nth(step: number, offset?: number): Collection<T>;
	/**
	 * The `random` method returns a random item from the collection.
	 *
	 * @param count - Optional number of random items to return
	 * @returns Random item(s), or undefined if empty
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .random()
	 * // → 3 (random)
	 *
	 * @example Multiple random items:
	 * collect([1, 2, 3, 4, 5])
	 *     .random(2)
	 * // → [2, 5] (random pair)
	 *
	 * @see {@link shuffle} - Randomize entire collection
	 * @see {@link first} - Get first item
	 *
	 * @category Finding
	 */
	random(number?: number | ((collection: Collection<T>) => number), preserveKeys?: boolean): T | Collection<T>;
	/**
	 * The `sliding` method returns a new collection of chunks representing a
	 * "sliding window" view of the items in the collection.
	 *
	 * @param size - Window size (default: 2)
	 * @param step - Step between windows (default: 1)
	 * @returns Collection of collections representing windows
	 *
	 * @example Default size=2, step=1:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding()
	 *     .toArray()
	 * // → [[1, 2], [2, 3], [3, 4], [4, 5]]
	 *
	 * @example With step=2:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding(2, 2)
	 *     .toArray()
	 * // → [[1, 2], [3, 4]]
	 *
	 * @example With size=3:
	 * collect([1, 2, 3, 4, 5])
	 *     .sliding(3)
	 *     .toArray()
	 * // → [[1, 2, 3], [2, 3, 4], [3, 4, 5]]
	 *
	 * @see {@link chunk} - Fixed-size chunks without overlap
	 * @see {@link split} - Split into N groups
	 *
	 * @category Grouping
	 */
	sliding(size?: number, step?: number): Collection<Collection<T>>;
	/**
	 * The `multiply` method creates multiple copies of all items in the collection.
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
	 * @see {@link pad} - Pad to a specific size
	 *
	 * @category Transforming
	 */
	multiply(multiplier: number): Collection<T>;
	/**
	 * The `replace` method replaces items in the collection by key. Existing keys will be
	 * overwritten with the new values. This is useful for merging settings or configurations
	 * where you want to ensure certain keys are updated.
	 *
	 * @param items - Object or collection with replacement values
	 * @returns New collection with replaced values
	 *
	 * @example Replace by numeric index:
	 * collect(['a', 'b', 'c'])
	 *     .replace({ 1: 'B', 2: 'C' })
	 *     .all()
	 * // → ['a', 'B', 'C']
	 *
	 * @example Replace object properties:
	 * collect({ name: 'Alice', age: 30 })
	 *     .replace({ age: 31 })
	 *     .all()
	 * // → { name: 'Alice', age: 31 }
	 *
	 * @see {@link merge} - Merge without replacing by numeric key
	 * @see {@link replaceRecursive} - Replace nested objects recursively
	 *
	 * @category Combining
	 */
	replace(items: Collectable<T>): Collection<T, CK>;
	/**
	 * The `replaceRecursive` method works like `replace`, but it will recurse into
	 * nested objects and apply the same replacement process to the inner values.
	 *
	 * @param items - Object or collection with replacement values
	 * @returns New collection with recursively replaced values
	 *
	 * @example Recursive replacement:
	 * collect({
	 *     user: { name: 'Alice', settings: { theme: 'dark', lang: 'en' } }
	 * }).replaceRecursive({
	 *     user: { settings: { theme: 'light' } }
	 * }).all()
	 * // → { user: { name: 'Alice', settings: { theme: 'light', lang: 'en' } } }
	 *
	 * @see {@link replace} - Shallow replacement
	 * @see {@link mergeRecursive} - Similar but merges arrays instead of replacing
	 *
	 * @category Combining
	 */
	replaceRecursive(items: Record<string, unknown> | CollectionParam): Collection<unknown, CK>;
	/**
	 * The `splice` method removes and returns a slice of items starting at the
	 * specified index. You may pass a second argument to limit the size of the
	 * removed slice, and a third argument containing replacement items.
	 * This method modifies the original collection.
	 *
	 * @param start - Starting index
	 * @param deleteCount - Number of items to remove
	 * @param replacement - Items to insert
	 * @returns Collection of removed items
	 *
	 * @example Remove from an index:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * const chunk = collection.splice(2)
	 * // chunk      → [3, 4, 5]
	 * // collection → [1, 2]
	 *
	 * @example Remove a specific length:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * const chunk = collection.splice(2, 1)
	 * // chunk      → [3]
	 * // collection → [1, 2, 4, 5]
	 *
	 * @example Replace items:
	 * const collection = collect([1, 2, 3, 4, 5])
	 * collection.splice(2, 1, [10, 11])
	 * collection.all()
	 * // → [1, 2, 10, 11, 4, 5]
	 *
	 * @see {@link slice} - Extract without mutation
	 * @see {@link take} - Take from start or end
	 *
	 * @category Transforming
	 */
	splice(offset: number, length?: number, replacement?: T | T[]): Collection<T, CK>;
	/**
	 * The `dot` method flattens a multi-dimensional collection into a single level
	 * collection that uses "dot" notation to indicate depth. This is useful for
	 * working with nested configuration or form data.
	 *
	 * @returns New collection with dot notation keys
	 *
	 * @example
	 * collect({
	 *     user: { name: 'John', address: { city: 'NYC' } }
	 * }).dot().all()
	 * // → { 'user.name': 'John', 'user.address.city': 'NYC' }
	 *
	 * @example Flatten configuration:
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
	 * @see {@link undot} - Expand dot notation back to nested structure
	 * @see {@link flatten} - Flatten nested arrays
	 *
	 * @category Transforming
	 */
	dot(): Collection<unknown>;
	/**
	 * The `undot` method expands a single-level collection that uses "dot" notation
	 * into a multi-dimensional collection. This is the inverse of the `dot` method.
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
	 * @example Expand form data:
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
	 * @see {@link dot} - Flatten to dot notation
	 *
	 * @category Transforming
	 */
	undot(): Collection<unknown>;
	/**
	 * The `unique` method returns all of the unique items in the collection.
	 *
	 * When dealing with nested objects, you may specify a key used to determine uniqueness.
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
	 * @example By property:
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
	 * @see {@link uniqueStrict} - strict equality (always)
	 * @see {@link duplicates} - Get the duplicate items instead
	 *
	 * @category Filtering
	 */
	unique(keyOrCallback?: ValueRetriever<T, unknown>, strict?: boolean): Collection<T>;
	/**
	 * The `uniqueStrict` method has the same signature as the `unique` method
	 * but uses strict comparison (`===`) to filter unique values.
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
	 * @example Compare with loose unique:
	 * collect([1, '1', 2, '2', 3])
	 *     .unique()
	 *     .all()
	 * // → [1, 2, 3] (loose comparison treats 1 and '1' as equal)
	 *
	 * @see {@link unique} - Loose equality comparison
	 * @see {@link duplicatesStrict} - Find duplicates using strict comparison
	 *
	 * @category Filtering
	 */
	uniqueStrict(keyOrCallback?: ValueRetriever<T, unknown>): Collection<T>;
	/**
	 * The `where` method filters the collection by a given key/value pair.
	 *
	 * The method uses "loose" comparisons when checking item values, meaning
	 * a string with an integer value will be considered equal to an integer
	 * of the same value. Use the `whereStrict` method for strict comparisons.
	 *
	 * You may optionally pass a comparison operator as the second argument.
	 * Supported operators: `=`, `==`, `!=`, `<>`, `<`, `>`, `<=`, `>=`.
	 *
	 * @example
	 * collect([
	 *     { product: 'Desk', price: 200 },
	 *     { product: 'Chair', price: 100 },
	 *     { product: 'Bookcase', price: 150 },
	 * ]).where('price', 100)
	 * // → [{ product: 'Chair', price: 100 }]
	 *
	 * @example You may also pass a comparison operator:
	 * collect([
	 *   { id: 1, total: 150 },
	 *   { id: 2, total: 50 },
	 *   { id: 3, total: 200 },
	 * ])
	 *   .where('total', '>', 100)
	 * // → [{ id: 1, total: 150 }, { id: 3, total: 200 }]
	 *
	 * @example To filter by nested property:
	 * collect([
	 *   { name: 'Taylor', address: { city: 'Amsterdam' } },
	 *   { name: 'Abigail', address: { city: 'London' } },
	 * ])
	 *   .where('address.city', 'Amsterdam')
	 * // → [{ name: 'Taylor', address: { city: 'Amsterdam' } }]
	 *
	 * @see {@link whereStrict} - strict type comparisons
	 * @see {@link whereIn} - matching against an array of values
	 * @see {@link whereNotIn} - excluding items in an array
	 * @see {@link whereBetween} - matching values in a range
	 * @see {@link whereNull} - matching null values
	 * @see {@link filter} - filtering with a custom callback
	 *
	 * @category Filtering
	 */
	where(key: string, operatorOrValue?: WhereOperator | unknown, value?: unknown): Collection<T, CK>;
	/**
	 * The `whereStrict` method filters the collection by a given key/value pair using strict
	 * comparison (`===`). Unlike `where`, this method distinguishes between values like `1` and `'1'`.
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
	 * @example Distinguish between null and undefined:
	 * collect([
	 *   { id: 1, value: null },
	 *   { id: 2, value: undefined },
	 *   { id: 3, value: 0 },
	 * ])
	 *   .whereStrict('value', null)
	 *   .all()
	 * // → [{ id: 1, value: null }]
	 *
	 * @see {@link where} - Loose equality comparison
	 * @see {@link whereIn} - Match against array of values
	 *
	 * @category Filtering
	 */
	whereStrict(key: string, value: unknown): Collection<T, CK>;
	/**
	 * The `whereIn` method filters the collection by a given key/value contained within the given array.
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
	 * @see {@link whereNotIn} - excluding items in an array
	 * @see {@link where} - Match single value
	 *
	 * @category Filtering
	 */
	whereIn(key: string, values: unknown[], strict?: boolean): Collection<T, CK>;
	/**
	 * The `whereInStrict` method filters the collection using strict comparison.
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
	 * @see {@link whereIn} - Loose comparison
	 * @see {@link whereNotInStrict} - Inverse
	 *
	 * @category Filtering
	 */
	whereInStrict(key: string, values: unknown[]): Collection<T, CK>;
	/**
	 * The `whereNotIn` method filters the collection by a given key/value not contained within the given array.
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
	 * @see {@link whereIn} - Include items matching array
	 * @see {@link reject} - Exclude by callback
	 *
	 * @category Filtering
	 */
	whereNotIn(key: string, values: unknown[], strict?: boolean): Collection<T, CK>;
	/**
	 * The `whereNotInStrict` method filters the collection using strict comparison.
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
	 * @see {@link whereNotIn} - Loose comparison
	 * @see {@link whereInStrict} - Inverse
	 *
	 * @category Filtering
	 */
	whereNotInStrict(key: string, values: unknown[]): Collection<T, CK>;
	/**
	 * The `whereBetween` method filters the collection by determining if a specified
	 * item value is within a given range (inclusive).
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
	 * @example Filter by age range:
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
	 * @see {@link whereNotBetween} - Exclude items within a range
	 * @see {@link where} - Filter by key/value comparison
	 *
	 * @category Filtering
	 */
	whereBetween(key: string, values: [number, number]): Collection<T, CK>;
	/**
	 * The `whereNotBetween` method filters the collection by determining if a specified item value
	 * is outside of a given range.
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
	 * @example Filter ages outside working age:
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
	 * @see {@link whereBetween} - Include items within a range
	 * @see {@link where} - Filter by key/value comparison
	 *
	 * @category Filtering
	 */
	whereNotBetween(key: string, values: [number, number]): Collection<T, CK>;
	/**
	 * The `whereNull` method filters the collection by determining if a specified
	 * item value is null or undefined.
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
	 * @example Filter items that are null:
	 * collect([1, null, 3, undefined, 5])
	 *     .whereNull()
	 *     .all()
	 * // → [null, undefined]
	 *
	 * @see {@link whereNotNull} - Filter items that are not null
	 * @see {@link where} - Filter by key/value comparison
	 *
	 * @category Filtering
	 */
	whereNull(key?: string): Collection<T, CK>;
	/**
	 * The `whereNotNull` method filters the collection by determining if a specified
	 * item value is not null and not undefined.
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
	 * @example Filter truthy items:
	 * collect([1, null, 3, undefined, 5])
	 *     .whereNotNull()
	 *     .all()
	 * // → [1, 3, 5]
	 *
	 * @see {@link whereNull} - Filter items that are null
	 * @see {@link filter} - Filter with custom callback
	 *
	 * @category Filtering
	 */
	whereNotNull(key?: string): Collection<T, CK>;
	/**
	 * The `whereInstanceOf` method filters the collection by a given class type,
	 * keeping only items that are instances of the specified class.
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
	 * @see {@link filter} - Filter with a custom callback
	 *
	 * @category Filtering
	 */
	whereInstanceOf<U>(type: new (...args: unknown[]) => U): Collection<U>;
	/**
	 * The `firstWhere` method returns the first element in the collection with the
	 * given key/value pair.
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
	 * @example With operator:
	 * collect([
	 *   { name: 'Taylor', age: 25 },
	 *   { name: 'Abigail', age: 28 },
	 * ])
	 *   .firstWhere('age', '>', 26)
	 * // → { name: 'Abigail', age: 28 }
	 *
	 * @see {@link first} - Get first item with callback
	 * @see {@link where} - Get all matching items
	 *
	 * @category Finding
	 */
	firstWhere(key: string, operatorOrValue?: WhereOperator | unknown, value?: unknown): T | undefined;
	/**
	 * The `each` method iterates over the items in the collection and passes each item to a closure.
	 *
	 * If you would like to stop iterating through the items, you may return false from your closure.
	 *
	 * @param callback - Function to execute for each item
	 * @returns The collection (for chaining)
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .each(n => console.log(n))
	 * // logs: 1, 2, 3
	 *
	 * @example To stop early:
	 * collect([1, 2, 3])
	 *     .each(n => {
	 *   if (n === 2) return false
	 *   console
	 *       .log(n)
	 * })
	 * // logs: 1
	 *
	 * @see {@link tap} - Execute callback on entire collection
	 * @see {@link map} - Transform items instead of side effects
	 * @see {@link eachSpread} - Spread array items as arguments
	 *
	 * @category Transforming
	 */
	each(callback: (value: T, key: string) => unknown): this;
	/**
	 * The `eachSpread` method iterates over the collection's items, passing each nested
	 * item value into the given callback as separate arguments.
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
	 * @example You may also access the key:
	 * collect([['a', 'b'], ['c', 'd']])
	 *     .eachSpread((first, second, key) => {
	 *         console.log(`${key}: ${first}, ${second}`);
	 *     })
	 *
	 * @example Return false to stop iteration:
	 * collect([[1, 2], [3, 4], [5, 6]])
	 *     .eachSpread((a, b) => {
	 *         if (a > 3) return false;
	 *         console.log(a + b);
	 *     })
	 * // Logs: 3, 7 (stops before [5, 6])
	 *
	 * @see {@link mapSpread} - Transform with spread arguments
	 * @see {@link each} - Iterate without spreading
	 *
	 * @category Transforming
	 */
	eachSpread(callback: (...args: unknown[]) => unknown): this;
	/**
	 * The `reduce` method reduces the collection to a single value, passing the result of each
	 * iteration into the subsequent iteration.
	 *
	 * The value for the accumulator on the first iteration is the initial value; on subsequent
	 * iterations, it is the value returned by the previous callback.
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
	 * @example To build an object:
	 * collect([
	 *   { id: 1, name: 'Taylor' },
	 *   { id: 2, name: 'Abigail' },
	 * ])
	 *   .reduce((carry, user) => {
	 *     carry[user.id] = user.name
	 *     return carry
	 *   }, {})
	 * // → { 1: 'Taylor', 2: 'Abigail' }
	 *
	 * @see {@link reduceSpread} - Reduce with spread arguments
	 * @see {@link reduceWithKeys} - Same as reduce (keys always available)
	 * @see {@link reduceInto} - Reduce by mutating an object
	 *
	 * @category Aggregating
	 */
	reduce<U>(callback: (accumulator: U, value: T, key: string) => U, initial: U): U;
	/**
	 * The `reduceSpread` method reduces the collection to multiple values using spread arguments.
	 *
	 * @param callback - Function receiving (...accumulators, item, key) and returning new accumulators
	 * @param initial - Starting values for each accumulator
	 * @returns Final accumulated values as a tuple
	 *
	 * @example Calculate sum and product together:
	 * collect([1, 2, 3, 4])
	 *     .reduceSpread(
	 *         (sum, product, item) => [sum + item, product * item],
	 *         0, 1
	 *     )
	 * // → [10, 24]
	 *
	 * @see {@link reduce} - Single accumulator
	 * @see {@link reduceInto} - Reduce by mutating an object
	 *
	 * @category Aggregating
	 */
	reduceSpread<U extends unknown[]>(callback: (...args: [...U, T, string]) => U, ...initial: U): U;
	/**
	 * The `reduceWithKeys` method reduces the collection with access to both value and key.
	 *
	 * This method works identically to `reduce` since the key is always provided as the third
	 * argument. It exists for API compatibility with Laravel.
	 *
	 * @param callback - Function receiving (carry, value, key) and returning next carry
	 * @param initial - Starting value for the carry
	 * @returns Final accumulated value
	 *
	 * @example Build a keyed object:
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .reduceWithKeys((carry, value, key) => {
	 *         carry[key] = value * 2
	 *         return carry
	 *     }, {})
	 * // → { a: 2, b: 4, c: 6 }
	 *
	 * @see {@link reduce} - Primary reduce method
	 *
	 * @category Aggregating
	 */
	reduceWithKeys<U>(callback: (carry: U, value: T, key: string) => U, initial: U): U;
	/**
	 * The `reduceInto` method reduces the collection into an existing object, mutating it.
	 *
	 * Unlike `reduce`, the callback does not return a value. Instead, it modifies the carry
	 * object directly. The same object is returned at the end.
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
	 * @example Populate an existing array:
	 * collect([
	 *   { name: 'Taylor', active: true },
	 *   { name: 'Abigail', active: true },
	 *   { name: 'James', active: false },
	 * ])
	 *   .reduceInto([], (carry, user) => {
	 *     if (user.active) carry.push(user.name)
	 *   })
	 * // → ['Taylor', 'Abigail']
	 *
	 * @see {@link reduce} - Reduce with immutable accumulator
	 * @see {@link reduceSpread} - Reduce to multiple values
	 *
	 * @category Aggregating
	 */
	reduceInto<U>(initial: U, callback: (carry: U, value: T, key: string) => void): U;
	/**
	 * The `every` method verifies that all elements of the collection pass a given truth test.
	 *
	 * Returns `true` if the callback returns truthy for every item. If the collection is
	 * empty, `every` returns `true` (vacuous truth).
	 *
	 * @param keyOrCallback - Property key or callback function
	 * @param operator - Comparison operator when using key/operator/value syntax
	 * @param value - Value to compare against
	 * @returns True if all items pass the test
	 *
	 * @example You may also pass a callback:
	 * collect([1, 2, 3])
	 *     .every(n => n < 10)
	 * // → true
	 *
	 * @example You may also pass a property key:
	 * collect([{ active: true }, { active: true }])
	 *     .every('active')
	 * // → true
	 *
	 * @example Or use key/operator/value syntax:
	 * collect([{ qty: 5 }, { qty: 10 }])
	 *     .every('qty', '>=', 5)
	 * // → true
	 *
	 * @see {@link some} - checking if any item passes
	 * @see {@link contains} - Check if a specific value exists
	 *
	 * @category Checking
	 */
	every(keyOrCallback: string | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): boolean;
	/**
	 * The `some` method is an alias for the `contains` method.
	 *
	 * It determines whether the collection contains any items that pass the given truth test.
	 * This method is useful for developers coming from JavaScript's Array.some() convention.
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
	 * @see {@link contains} - Primary method (identical behavior)
	 * @see {@link every} - checking if all items pass
	 *
	 * @category Checking
	 */
	some(keyOrCallback: T | ((value: T, key: string) => boolean), operator?: unknown, value?: unknown): boolean;
	/**
	 * The `toPrettyJson` method converts the collection into a formatted JSON string
	 * with indentation for readability.
	 *
	 * @param indent - Number of spaces for indentation (default: 2)
	 * @returns Formatted JSON string
	 *
	 * @example
	 * collect({ name: 'Taylor', age: 25 })
	 *     .toPrettyJson()
	 * // → '{\n  "name": "Taylor",\n  "age": 25\n}'
	 *
	 * @example Custom indentation:
	 * collect([1, 2, 3])
	 *     .toPrettyJson(4)
	 * // → '[\n    1,\n    2,\n    3\n]'
	 *
	 * @see {@link toJson} - Compact JSON
	 *
	 * @category Finding
	 */
	toPrettyJson(): string;
	/**
	 * The `collect` method returns a new Collection instance with the current items.
	 * This is useful when you want to break the chain and get a fresh collection,
	 * or convert a subclass back to a base Collection.
	 *
	 * @returns New Collection instance with the same items
	 *
	 * @example Create an independent copy:
	 * const original = collect([1, 2, 3])
	 * const copy = original.collect()
	 * // original and copy are separate instances
	 *
	 * @example Break the chain:
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 *     .collect()
	 *     .filter(n => n > 2)
	 *     .all()
	 * // → [4, 6]
	 *
	 * @see {@link toBase} - Convert subclass to base Collection
	 *
	 * @category Transforming
	 */
	collect(): Collection<T>;
	/**
	 * The `toBase` method returns a base Collection instance from the current collection.
	 * This is useful when working with collection subclasses and you need to ensure
	 * you have a standard Collection instance.
	 *
	 * @returns Base Collection instance
	 *
	 * @example Convert subclass to base:
	 * class CustomCollection extends Collection {}
	 * const custom = new CustomCollection([1, 2, 3])
	 * const base = custom.toBase()
	 * // base instanceof Collection === true
	 *
	 * @see {@link collect} - Create a new collection copy
	 *
	 * @category Transforming
	 */
	toBase(): Collection<T>;
	/**
	 * The `pipe` method passes the collection to the given closure and returns the result
	 * of the executed closure. This is useful for wrapping the collection in custom logic
	 * or breaking out of the method chain when needed.
	 *
	 * @param callback - Function that receives the collection
	 * @returns Result of the callback
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .pipe(c => c.sum() * 2)
	 * // → 12
	 *
	 * @example For conditional logic:
	 * collect([
	 *   { name: 'Taylor' },
	 *   { name: 'Abigail' },
	 *   { name: 'James' },
	 * ])
	 *   .pipe(c => c.isEmpty() ? 'No users' : `${c.count()} users`)
	 * // → '3 users'
	 *
	 * @example Chain with external function:
	 * const formatUsers = (c) => c.pluck('name').join(', ')
	 * collect([{ name: 'Taylor' }, { name: 'Abigail' }])
	 *     .pipe(formatUsers)
	 * // → 'Taylor, Abigail'
	 *
	 * @see {@link tap} - Execute callback but return collection unchanged
	 * @see {@link pipeInto} - Pass collection to a class constructor
	 * @see {@link pipeThrough} - Pass through multiple callbacks
	 *
	 * @category Transforming
	 */
	pipe<U>(callback: (collection: this) => U): U;
	/**
	 * The `pipeInto` method creates a new instance of the given class and passes the
	 * collection into the constructor. This is useful for wrapping the collection in
	 * domain-specific objects or adapters.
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
	 * @see {@link pipe} - Pass collection to a callback
	 * @see {@link mapInto} - Create instances from each item
	 *
	 * @category Transforming
	 */
	pipeInto<U>(classType: new (collection: this) => U): U;
	/**
	 * The `pipeThrough` method passes the collection through a series of callbacks and
	 * returns the final result. Each callback receives the result of the previous callback,
	 * creating a pipeline of transformations.
	 *
	 * @param callbacks - Array of functions to pipe through
	 * @returns Final result after all callbacks
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .pipeThrough([
	 *         c => c.sum(),      // 6
	 *         n => n * 2,        // 12
	 *         n => `Total: ${n}` // 'Total: 12'
	 *     ])
	 * // → 'Total: 12'
	 *
	 * @example For composable transformations:
	 * const addTax = (c) => c.map(p => p * 1.1)
	 * const round = (c) => c.map(p => Math.round(p))
	 * collect([100, 200])
	 *     .pipeThrough([addTax, round])
	 *     .all()
	 * // → [110, 220]
	 *
	 * @see {@link pipe} - Pass through a single callback
	 *
	 * @category Transforming
	 */
	pipeThrough<R>(callbacks: ((value: unknown) => unknown)[]): R;
	/**
	 * Pass the collection to the given callback and return it unchanged.
	 *
	 * Useful for debugging or side effects mid-chain.
	 *
	 * @param callback - Function receiving the collection
	 * @returns The collection (unchanged)
	 *
	 * @example To debug mid-chain:
	 * collect([1, 2, 3])
	 *   .map(n => n * 2)
	 *   .tap(c => console.log(c.all()))
	 *   .filter(n => n > 2)
	 *
	 * @see {@link each} - Execute callback for each item
	 * @see {@link pipe} - Transform and return callback result
	 * @see {@link dump} - Log collection contents
	 *
	 * @category Transforming
	 */
	tap(callback?: (collection: this) => void): this;
	/**
	 * The `dump` method outputs the collection's items to the console and returns the
	 * collection, allowing you to inspect the contents at any point in a method chain
	 * without interrupting the flow.
	 *
	 * @param label - Optional label to display with the output
	 * @returns The collection (for chaining)
	 *
	 * @example Debug mid-chain:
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
	 * @see {@link dd} - Dump and halt execution
	 * @see {@link tap} - Execute any callback mid-chain
	 *
	 * @category Transforming
	 */
	dump(...args: unknown[]): this;
	/**
	 * The `dd` method outputs the collection's items to the console and then throws
	 * an error to halt script execution. This is useful for debugging when you want
	 * to inspect the collection and stop processing. The name comes from "dump and die."
	 *
	 * @param label - Optional label to display with the output
	 * @throws Always throws after dumping
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .map(n => n * 2)
	 *     .dd()  // Logs: [2, 4, 6], then throws
	 *     .filter(n => n > 3)  // Never reached
	 *
	 * @example With a label:
	 * collect(users)
	 *     .filter(u => u.active)
	 *     .dd('active users')  // Logs active users, then throws
	 *
	 * @see {@link dump} - Dump without halting
	 *
	 * @category Transforming
	 */
	dd(...args: unknown[]): never;
	/**
	 * The `ensure` method may be used to verify that all elements of a collection
	 * are of a given type or list of types. Otherwise, an exception will be thrown.
	 *
	 * @param types - Type or array of types to check against
	 * @returns The collection (for chaining)
	 * @throws UnexpectedValueException if any item doesn't match
	 *
	 * @example With primitive type:
	 * collect([1, 2, 3])
	 *     .ensure('number')
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @example With class:
	 * class User {}
	 * collect([new User(), new User()])
	 *     .ensure(User)
	 *     .all()
	 * // → [User, User]
	 *
	 * @example Multiple types:
	 * collect([1, 'hello', 2])
	 *     .ensure(['number', 'string'])
	 *     .all()
	 * // → [1, 'hello', 2]
	 *
	 * @example Throws on mismatch:
	 * collect([1, 'hello'])
	 *     .ensure('number')
	 * // throws UnexpectedValueException
	 *
	 * @category Checking
	 */
	ensure(type: string | (new (...args: never[]) => unknown) | (string | (new (...args: never[]) => unknown))[]): this;
	/**
	 * The `forPage` method returns a new collection containing the items that
	 * would be present on a given page number.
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
	 * @example First page:
	 * collect([1, 2, 3, 4, 5])
	 *     .forPage(1, 2)
	 *     .all()
	 * // → [1, 2]
	 *
	 * @see {@link chunk} - Split into fixed-size chunks
	 * @see {@link take} - Take first N items
	 * @see {@link skip} - Skip first N items
	 *
	 * @category Filtering
	 */
	forPage(page: number, perPage: number): Collection<T>;
	/**
	 * The `value` method retrieves a given value from the first element of the collection.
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
	 * @example With default:
	 * collect([])
	 *     .value('name', 'Unknown')
	 * // → 'Unknown'
	 *
	 * @see {@link pluck} - Get values from all items
	 * @see {@link first} - Get first item
	 *
	 * @category Finding
	 */
	value<K extends keyof T>(key: K, defaultValue?: T[K] | (() => T[K])): T[K] | undefined;
	/**
	 * The `when` method executes the given callback when the first argument evaluates to true.
	 * The collection instance and the resolved value are passed to the closure.
	 * An optional second callback is executed when the condition is falsy.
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
	 * @example You may pass a callback as the condition:
	 * collect([1, 2, 3])
	 *     .when(c => c.count() > 2, c => c.take(2))
	 *     .all()
	 * // → [1, 2]
	 *
	 * @example You may pass a default callback:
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
	 * @see {@link unless} - Execute when condition is falsy
	 * @see {@link whenEmpty} - Execute when collection is empty
	 * @see {@link whenNotEmpty} - Execute when collection has items
	 *
	 * @category Transforming
	 */
	when<V, U = this>(
		value: V | ((self: this) => V),
		callback?: (self: this, value: V) => U,
		defaultCallback?: (self: this, value: V) => U,
	): this | U;
	/**
	 * The `unless` method executes the given callback when the first argument evaluates to false.
	 * This is the inverse of the `when` method. An optional second callback is executed when
	 * the condition is truthy.
	 *
	 * @param condition - Value or callback returning a value to test
	 * @param callback - Callback to execute when condition is falsy
	 * @param defaultCallback - Optional callback to execute when condition is truthy
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example To skip filtering for admins:
	 * const isAdmin = false
	 * collect([
	 *   { title: 'Public Post', public: true },
	 *   { title: 'Draft', public: false },
	 * ])
	 *   .unless(isAdmin, c => c.where('public', true))
	 *   .all()
	 * // → [{ title: 'Public Post', public: true }]
	 *
	 * @example You may pass a default callback:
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
	 * @see {@link when} - Execute when condition is truthy
	 * @see {@link unlessEmpty} - Execute when collection is not empty
	 * @see {@link unlessNotEmpty} - Execute when collection is empty
	 *
	 * @category Transforming
	 */
	unless<V, U = this>(
		value: V | ((self: this) => V),
		callback?: (self: this, value: V) => U,
		defaultCallback?: (self: this, value: V) => U,
	): this | U;
	/**
	 * The `whenEmpty` method executes the given callback when the collection is empty.
	 * An optional second callback is executed when the collection is not empty.
	 *
	 * @param callback - Callback to execute when collection is empty
	 * @param defaultCallback - Optional callback to execute when collection is not empty
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example To provide defaults for an empty collection:
	 * collect([])
	 *     .whenEmpty(c => c.push('default'))
	 *     .all()
	 * // → ['default']
	 *
	 * @example To log empty state:
	 * collect([])
	 *   .whenEmpty(() => console.log('No results found'))
	 * // logs: 'No results found'
	 *
	 * @see {@link whenNotEmpty} - Execute when collection has items
	 * @see {@link when} - Execute on arbitrary condition
	 * @see {@link isEmpty} - Check if collection is empty
	 *
	 * @category Transforming
	 */
	whenEmpty<U = this>(callback: (collection: this) => U, defaultCallback?: (collection: this) => U): this | U;
	/**
	 * The `whenNotEmpty` method executes the given callback when the collection is not empty.
	 * An optional second callback is executed when the collection is empty.
	 *
	 * @param callback - Callback to execute when collection has items
	 * @param defaultCallback - Optional callback to execute when collection is empty
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example To process only if items exist:
	 * collect([
	 *   { id: 1, total: 100 },
	 *   { id: 2, total: 200 },
	 * ])
	 *   .whenNotEmpty(c => c.pluck('total'))
	 *   .all()
	 * // → [100, 200]
	 *
	 * @example You may pass an empty fallback:
	 * collect([{ name: 'Taylor' }])
	 *   .whenNotEmpty(
	 *     c => c.first(),
	 *     () => 'No results'
	 *   )
	 * // → { name: 'Taylor' }
	 *
	 * @see {@link whenEmpty} - Execute when collection is empty
	 * @see {@link unlessEmpty} - Alias for whenNotEmpty
	 * @see {@link isNotEmpty} - Check if collection has items
	 *
	 * @category Transforming
	 */
	whenNotEmpty<U = this>(callback: (collection: this) => U, defaultCallback?: (collection: this) => U): this | U;
	/**
	 * The `unlessEmpty` method executes the given callback when the collection is not empty.
	 * This is an alias for {@link whenNotEmpty}.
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
	 * @example With empty collection (callback not executed):
	 * collect([])
	 *     .unlessEmpty(c => c.push('item'))
	 *     .all()
	 * // → []
	 *
	 * @see {@link whenNotEmpty} - Canonical method
	 * @see {@link unlessNotEmpty} - Execute when collection IS empty
	 *
	 * @category Transforming
	 */
	unlessEmpty<U = this>(callback: (collection: this) => U, defaultCallback?: (collection: this) => U): this | U;
	/**
	 * The `unlessNotEmpty` method executes the given callback when the collection is empty.
	 * This is an alias for {@link whenEmpty}.
	 *
	 * @param callback - Callback to execute when collection is empty
	 * @param defaultCallback - Optional callback to execute when collection has items
	 * @returns Result of executed callback, or the collection unchanged
	 *
	 * @example To provide a default value for empty results:
	 * collect([])
	 *     .unlessNotEmpty(() => collect(['No data']))
	 *     .all()
	 * // → ['No data']
	 *
	 * @example With non-empty collection (callback not executed):
	 * collect([1, 2, 3])
	 *     .unlessNotEmpty(() => collect(['default']))
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @see {@link whenEmpty} - Canonical method
	 * @see {@link unlessEmpty} - Execute when collection is NOT empty
	 *
	 * @category Transforming
	 */
	unlessNotEmpty<U = this>(callback: (collection: this) => U, defaultCallback?: (collection: this) => U): this | U;
	/**
	 * The `offsetExists` method determines if a key exists at the given offset.
	 *
	 * This method implements the ArrayAccess interface pattern, allowing bracket-style
	 * key existence checks. It is used internally for array-like access.
	 *
	 * @param key - Key to check
	 * @returns True if the key exists
	 *
	 * @example
	 * collect({ a: 1, b: 2 })
	 *     .offsetExists('a')
	 * // → true
	 *
	 * @example Check numeric index:
	 * collect(['x', 'y', 'z'])
	 *     .offsetExists(1)
	 * // → true
	 *
	 * @see {@link has} - Primary method for key existence checks
	 * @see {@link offsetGet} - Get value at offset
	 *
	 * @category Checking
	 */
	offsetExists(key: string | number): boolean;
	/**
	 * The `offsetGet` method returns the value at a given offset.
	 *
	 * Part of the ArrayAccess interface for bracket-style access. Unlike
	 * `get()`, this method does not support default values and returns
	 * `undefined` for missing keys.
	 *
	 * @param key - The key to retrieve
	 * @returns The value at the given key, or `undefined` if not found
	 *
	 * @example
	 * collect({ name: 'Taylor', role: 'Developer' })
	 *     .offsetGet('name')
	 * // → 'Taylor'
	 *
	 * @example With numeric index:
	 * collect(['a', 'b', 'c'])
	 *     .offsetGet(1)
	 * // → 'b'
	 *
	 * @see {@link get} - Primary method with default value support
	 * @see {@link offsetExists} - Check if key exists
	 * @see {@link offsetSet} - Set value at offset
	 *
	 * @category Finding
	 */
	offsetGet(key: string | number): T;
	/**
	 * The `offsetSet` method sets the value at a given offset.
	 *
	 * Part of the ArrayAccess interface for bracket-style assignment. If the key is `null`,
	 * the value is appended to the collection (like `push`). This method modifies the
	 * collection in place.
	 *
	 * @param key - The key to set, or null to append
	 * @param value - The value to set
	 *
	 * @example Set a value by key:
	 * const collection = collect({ a: 1 })
	 * collection.offsetSet('b', 2)
	 * collection.all()
	 * // → { a: 1, b: 2 }
	 *
	 * @example Append with null key:
	 * const collection = collect([1, 2])
	 * collection.offsetSet(null, 3)
	 * collection.all()
	 * // → [1, 2, 3]
	 *
	 * @example Update existing value:
	 * const collection = collect({ name: 'John' })
	 * collection.offsetSet('name', 'Jane')
	 * collection.get('name')
	 * // → 'Jane'
	 *
	 * @see {@link put} - Primary method for setting values
	 * @see {@link push} - Append to collection
	 * @see {@link offsetGet} - Get value at offset
	 *
	 * @category Transforming
	 */
	offsetSet(key: string | number | null, value: T): void;
	/**
	 * The `offsetUnset` method removes the value at a given offset.
	 *
	 * Part of the ArrayAccess interface for bracket-style deletion. This method modifies
	 * the collection in place, like {@link forget}.
	 *
	 * @param key - The key to remove
	 *
	 * @example Remove by key:
	 * const collection = collect({ a: 1, b: 2, c: 3 })
	 * collection.offsetUnset('b')
	 * collection.all()
	 * // → { a: 1, c: 3 }
	 *
	 * @example Remove by index:
	 * const collection = collect(['x', 'y', 'z'])
	 * collection.offsetUnset(1)
	 * collection.all()
	 * // → ['x', 'z']
	 *
	 * @see {@link forget} - Primary method for removing items
	 * @see {@link pull} - Remove and return a value
	 * @see {@link offsetSet} - Set value at offset
	 *
	 * @category Transforming
	 */
	offsetUnset(key: string | number): void;
	/**
	 * The `with` method pairs the collection with a related collection, creating a
	 * WithCollection that allows ORM-style operations where each primary item can be
	 * processed alongside filtered related items.
	 *
	 * @param related - Collection of related items
	 * @returns WithCollection for chained operations
	 *
	 * @example Pair users with their orders:
	 * const users = collect([{ id: 1, name: 'Alice' }]);
	 * const orders = collect([{ userId: 1, total: 100 }]);
	 * users.with(orders).map((user, related) => ({
	 *   ...user,
	 *   orderCount: related.count(),
	 * }))
	 *
	 * @see {@link crossJoin} - Create cartesian product of two collections
	 * @see {@link zip} - Pair items by index
	 *
	 * @category Combining
	 */
	with<U>(related: ProxiedCollection<U, CollectionKind>): WithCollection<T, U>;
	/**
	 * The `lazy` method returns a new LazyCollection instance from the underlying items.
	 *
	 * This is particularly useful when you need to perform transformations on a large collection
	 * and want to defer processing until the items are actually needed. LazyCollection only
	 * processes items as they're consumed, which can significantly reduce memory usage and
	 * improve performance for large datasets.
	 *
	 * @returns A LazyCollection wrapping the same items
	 *
	 * @example Convert to lazy for deferred processing:
	 * collect([1, 2, 3, 4, 5])
	 *     .lazy()
	 *     .map(n => n * 2)
	 *     .filter(n => n > 4)
	 *     .take(2)
	 *     .all()
	 * // → [6, 8]
	 *
	 * @example Memory-efficient processing of large data:
	 * const hugeArray = Array.from({ length: 1000000 }, (_, i) => i)
	 * collect(hugeArray)
	 *     .lazy()
	 *     .filter(n => n % 1000 === 0)
	 *     .map(n => n * 2)
	 *     .take(10)
	 *     .all()
	 * // Only processes items until 10 matches found
	 *
	 * @example Chaining with eager collection methods:
	 * collect(['a', 'b', 'c'])
	 *     .lazy()
	 *     .map(s => s.toUpperCase())
	 *     .collect()  // Convert back to eager Collection
	 *     .join(', ')
	 * // → 'A, B, C'
	 *
	 * @see {@link collect} - Convert back to eager Collection
	 *
	 * @category Transforming
	 */
	lazy(): ProxiedLazyCollection<T>;
	/**
	 * Find the first item matching a predicate without creating LazyCollection.
	 * Faster than `.lazy().first()` for simple lookups.
	 *
	 * @param callback - Optional predicate function to test each item
	 * @returns The first matching item, or undefined if none found
	 *
	 * @example Get first item:
	 * collect([1, 2, 3]).lazyFirst()
	 * // → 1
	 *
	 * @example Find first matching item:
	 * collect([1, 2, 3, 4, 5])
	 *     .lazyFirst(n => n > 3)
	 * // → 4
	 *
	 * @see {@link first} - Standard first method
	 * @see {@link lazy} - Convert to lazy collection
	 *
	 * @category Searching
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
