/**
 * Minimal Collection class - the core state container.
 * Methods are attached via createCollection() or imported from methods/.
 *
 * This file should stay small (~500 lines). All methods go in src/methods/.
 */

import { allOpsCompilable, type ExecutionMode, type Operation, runPipeline } from './pipeline.ts';
import {
	COLLECTION_BRAND,
	type CollectInput,
	type CollectionKind,
	type CollectionLike,
	isPlainObject,
} from './types.ts';

/** Shared macro registry for Collection */
const collectionMacros: Map<string, (...args: unknown[]) => unknown> = new Map();

/**
 * Core Collection class with minimal functionality.
 * Methods are attached dynamically via createCollection() or prototype extension.
 */
// The brand is typed through this merged interface and set on the prototype, because
// isolatedDeclarations cannot emit a computed class field keyed by an imported symbol.
// biome-ignore lint/correctness/noUnusedVariables: type parameters must match the class to merge
export interface CoreCollection<T, CK extends CollectionKind = 'array'> {
	readonly [COLLECTION_BRAND]: true;
}

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: see the interface above
export class CoreCollection<T, CK extends CollectionKind = 'array'> implements CollectionLike<T> {
	static {
		Object.defineProperty(CoreCollection.prototype, COLLECTION_BRAND, { value: true });
	}

	protected _items: Record<string, T> | null = null;
	protected _lazyItems = false;
	protected _isAssociative: boolean;
	protected _nextNumericKey: number | null = null;

	#arrayItems: T[] | null = null;
	#source: Iterable<T> | (() => Generator<T>) | null = null;
	#sourceTransferred = false;
	#ops: Operation[] = [];

	constructor(items: CollectInput<T> | CoreCollection<T, CollectionKind> = [], isAssociative?: boolean) {
		if (items instanceof CoreCollection) {
			this._copyFrom(items);
		} else if (Array.isArray(items) && isAssociative !== true) {
			this.#arrayItems = items;
			this._lazyItems = true;
		} else if (Array.isArray(items)) {
			this._items = Object.fromEntries(items.map((v, i) => [String(i), v]));
			this.#arrayItems = null;
		} else if (typeof items === 'function') {
			this.#source = items as () => Generator<T>;
		} else if (typeof items === 'object' && items !== null && Symbol.iterator in items) {
			this.#source = items as Iterable<T>;
		} else if (isPlainObject<T>(items)) {
			this._items = { ...items };
			this.#arrayItems = null;
		} else {
			this._items = {};
			this.#arrayItems = null;
		}

		if (isAssociative !== undefined) {
			this._isAssociative = isAssociative;
		} else if (items instanceof CoreCollection) {
			this._isAssociative = items._isAssociative;
		} else if (Array.isArray(items)) {
			this._isAssociative = false;
		} else if (this.#source !== null) {
			this._isAssociative = false;
		} else {
			this._isAssociative = true;
		}
	}

	/** Copy state from another collection (for clone/extend) */
	protected _copyFrom(source: CoreCollection<T, CollectionKind>): void {
		let copied = false;
		try {
			// A pipeline fork's items are its source plus pending operations
			if (source.#ops.length > 0) source.#resolveOps();
			this._items = source._items ? { ...source._items } : null;
			this.#arrayItems = source.#arrayItems ? [...source.#arrayItems] : null;
			this._lazyItems = source._lazyItems;
			this.#source = source.#source;
			this.#sourceTransferred = source.#sourceTransferred;
			copied = true;
		} catch {
			// Proxied or subclassed - use public API
		}
		if (!copied) {
			const all = source.all();
			if (Array.isArray(all)) {
				this.#arrayItems = [...all];
				this._lazyItems = true;
			} else {
				this._items = { ...all };
				this.#arrayItems = null;
			}
		}
	}

	/** Lazy getter: materializes Record from #arrayItems on first access */
	protected get items(): Record<string, T> {
		if (this.#ops.length > 0) this.#resolveOps();
		if (this._lazyItems && this.#arrayItems) {
			this._items = Object.fromEntries(this.#arrayItems.map((v, i) => [String(i), v]));
			this._lazyItems = false;
		}
		if (this._items !== null) {
			return this._items;
		}
		if (this.#sourceTransferred) {
			throw new Error('Collection source was transferred to lazy(). Use the LazyCollection instead.');
		}
		if (this.#source !== null) {
			const source = this.#source;
			this.#source = null;
			this.#arrayItems = [...this._iterateSource(source)];
			this._items = Object.fromEntries(this.#arrayItems.map((v, i) => [String(i), v]));
			this._lazyItems = false;
			return this._items;
		}
		this._items = {};
		return this._items;
	}

	protected set items(value: Record<string, T>) {
		this._items = value;
		this._lazyItems = false;
	}

	private *_iterateSource(source: Iterable<T> | (() => Generator<T>)): Generator<T> {
		if (typeof source === 'function') {
			yield* source();
		} else {
			yield* source;
		}
	}

	// === State Accessors (for methods) ===

	/**
	 * Get the raw array if this is array-backed, null otherwise. Callers must not mutate it.
	 *
	 * Pending pipeline operations run once and the result replaces them. With `limit`, a
	 * caller that needs only the first `limit` items lets the pipeline stop early; the
	 * array returned then holds at least those items (and may hold more).
	 */
	getArrayItems(limit?: number): T[] | null {
		if (this.#ops.length > 0) {
			if (limit !== undefined) return this._execute(limit);
			this.#resolveOps();
		}
		return this.#arrayItems;
	}

	/** Run the pending operations and keep their result as this collection's items. */
	#resolveOps(): void {
		const result = this._execute();
		this.#ops = [];
		this.#arrayItems = result;
		this._items = null;
		this._lazyItems = true;
	}

	/** Get the raw record representation */
	getItems(): Record<string, T> {
		return this.items;
	}

	/** Whether this collection is associative (object) vs array-backed */
	get isAssociative(): boolean {
		return this._isAssociative;
	}

	/** Check if this is array-backed (not associative) */
	isArrayBacked(): boolean {
		return this.#arrayItems !== null;
	}

	/** Check if there are pending pipeline operations */
	hasPendingOps(): boolean {
		return this.#ops.length > 0;
	}

	/** Mark the source as transferred (for lazy() ownership tracking) */
	markSourceTransferred(): void {
		if (this.#source !== null) {
			this.#sourceTransferred = true;
		}
	}

	/** Check if the source has already been transferred */
	isSourceTransferred(): boolean {
		return this.#sourceTransferred;
	}

	/** Get the raw source (generator/iterable) if available */
	getSource(): Iterable<T> | (() => Generator<T>) | null {
		return this.#source;
	}

	// === Instance Creation ===

	/** Create a new collection instance with the same kind settings */
	/**
	 * Create a collection of the same kind. An array result is a list unless
	 * `isAssociative` says otherwise; an object result keeps this collection's kind.
	 */
	newInstance<U>(items: U[] | Record<string, U>, isAssociative?: boolean): CoreCollection<U, CK> {
		return new CoreCollection<U, CK>(items, isAssociative ?? (Array.isArray(items) ? false : this._isAssociative));
	}

	// === Macro System ===

	static macro(name: string, fn: (...args: never[]) => unknown): void {
		collectionMacros.set(name, fn as (...args: unknown[]) => unknown);
	}

	static hasMacro(name: string): boolean {
		return collectionMacros.has(name);
	}

	static flushMacros(): void {
		collectionMacros.clear();
	}

	static getMacro(name: string): ((...args: unknown[]) => unknown) | undefined {
		return collectionMacros.get(name);
	}

	// === Static Factory Methods ===

	/** Create a new collection from items */
	static make<U>(items: CollectInput<U> = []): CoreCollection<U, CollectionKind> {
		return new CoreCollection<U, CollectionKind>(items);
	}

	/** Wrap a value in a collection (returns unchanged if already a collection) */
	static wrap<U>(value: Iterable<U> | U): CoreCollection<U, 'array'> {
		if (Array.isArray(value)) return new CoreCollection(value);
		if (value && typeof value === 'object' && Symbol.iterator in value) {
			return new CoreCollection([...(value as Iterable<U>)]);
		}
		return new CoreCollection([value as U]);
	}

	/** Unwrap a collection or array to a plain array */
	static unwrap<U>(value: U[] | CoreCollection<U, CollectionKind>): U[] {
		if (value instanceof CoreCollection) return value.toArray() as U[];
		if (Array.isArray(value)) return value;
		// Check for duck-typed collections with toArray
		if (typeof value === 'object' && value !== null && 'toArray' in value) {
			const obj = value as { toArray?: unknown };
			if (typeof obj.toArray === 'function') {
				return (obj.toArray as () => U[])();
			}
		}
		// Return as-is for other types (handles @ts-expect-error tests with primitives)
		return value as unknown as U[];
	}

	/** Create an empty collection */
	static empty<U>(): CoreCollection<U, 'array'> {
		return new CoreCollection<U, 'array'>([]);
	}

	/** Create a collection of numbers in a range */
	static range(from: number, to: number): CoreCollection<number, 'array'> {
		const result: number[] = [];
		const step = from <= to ? 1 : -1;
		for (let i = from; step > 0 ? i <= to : i >= to; i += step) {
			result.push(i);
		}
		return new CoreCollection(result);
	}

	/** Create a collection by calling a callback n times */
	static times<U>(n: number, callback?: (index: number) => U): CoreCollection<U | number, 'array'> {
		if (n < 1) return new CoreCollection([]);
		const result: (U | number)[] = [];
		for (let i = 1; i <= n; i++) {
			result.push(callback ? callback(i) : i);
		}
		return new CoreCollection(result);
	}

	/** Create a collection from a JSON string */
	static fromJson<U>(json: string): CoreCollection<U, CollectionKind> {
		return new CoreCollection(JSON.parse(json));
	}

	// === Pipeline System ===

	/** Add a deferred operation (creates new collection for immutability) */
	protected _extend(op: Operation): CoreCollection<T, CK> {
		// newInstance keeps the prototype of a createCollection() collection
		const fork = this.newInstance(this.#arrayItems ?? [], this._isAssociative) as CoreCollection<T, CK>;
		fork.#ops = [...this.#ops, op];
		return fork;
	}

	/** Execute pending operations */
	protected _execute(limit?: number): T[] {
		const source = this.#arrayItems ?? Object.values(this._items ?? {});
		if (this.#ops.length === 0) {
			return limit !== undefined && limit < source.length ? source.slice(0, limit) : source;
		}
		return runPipeline(this.#ops, source, limit);
	}

	/** Choose optimal execution mode */
	protected _chooseMode(terminal: string): ExecutionMode {
		if (!this.#arrayItems) return 'iterator';
		if (this.#ops.length === 0) return 'eager';
		if (!allOpsCompilable(this.#ops)) return 'iterator';
		if (this.#arrayItems.length < 1000 && terminal === 'all') return 'eager';
		return 'compiled';
	}

	/** Debug method to explain pipeline state */
	_explain(terminal = 'all'): {
		source: 'array' | 'object' | 'generator';
		sourceSize: number | 'unknown';
		ops: Operation[];
		mode: ExecutionMode;
		allCompilable: boolean;
		reason: string;
	} {
		const source = this.#arrayItems ? 'array' : this.#source ? 'generator' : 'object';
		const sourceSize = this.#arrayItems
			? this.#arrayItems.length
			: source === 'object'
				? Object.keys(this.items).length
				: 'unknown';
		const compilable = allOpsCompilable(this.#ops);
		const mode = this._chooseMode(terminal);

		let reason: string;
		if (!this.#arrayItems) {
			reason = 'Non-array source requires iterator mode';
		} else if (this.#ops.length === 0) {
			reason = 'No pending operations - direct access';
		} else if (!compilable) {
			reason = 'Contains callback-based operations - requires iterator';
		} else if (typeof sourceSize === 'number' && sourceSize < 1000 && terminal === 'all') {
			reason = 'Small array with full terminal - eager is acceptable';
		} else {
			reason = 'Key-based operations - compiled loop optimal';
		}

		return {
			source,
			sourceSize,
			ops: [...this.#ops],
			mode,
			allCompilable: compilable,
			reason,
		};
	}

	/** Ensure source is consumed and return array if available */
	protected ensureConsumed(): T[] | null {
		if (this.#source !== null) {
			const source = this.#source;
			this.#source = null;
			this.#arrayItems = [...this._iterateSource(source)];
			this._lazyItems = true;
		}
		return this.#arrayItems;
	}

	/** Invalidate cached array items (after mutation) */
	protected invalidateArrayItems(): void {
		void this.items;
		this.#arrayItems = null;
	}

	/** Get next numeric key for push operations */
	protected getNextNumericKey(): number {
		if (this._nextNumericKey === null) {
			const numericKeys = Object.keys(this.items)
				.map(Number)
				.filter((n) => !Number.isNaN(n));
			this._nextNumericKey = numericKeys.length > 0 ? Math.max(...numericKeys) + 1 : 0;
		}
		return this._nextNumericKey;
	}

	/** Invalidate next numeric key cache */
	protected invalidateNextNumericKey(): void {
		this._nextNumericKey = null;
	}

	// === Terminal Methods (always available) ===

	/**
	 * The `all` method returns the underlying array or object represented by the collection:
	 *
	 * @returns The underlying items as an array or object
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .all()
	 * // → [1, 2, 3]
	 *
	 * @example
	 * collect({ name: 'Taylor', role: 'Developer' })
	 *     .all()
	 * // → { name: 'Taylor', role: 'Developer' }
	 *
	 * @category Finding
	 */
	all(): CK extends 'array' ? T[] : Record<string, T> {
		if (this.#ops.length > 0 && this.#arrayItems) {
			const result = this._execute();
			return (result === this.#arrayItems ? [...result] : result) as CK extends 'array' ? T[] : Record<string, T>;
		}
		const arr = this.ensureConsumed();
		if (arr) {
			return [...arr] as CK extends 'array' ? T[] : Record<string, T>;
		}
		return (this._isAssociative ? { ...this.items } : Object.values(this.items)) as CK extends 'array'
			? T[]
			: Record<string, T>;
	}

	/**
	 * The `toArray` method converts the collection into a plain array or object.
	 * - For sequential arrays, returns a plain array
	 * - For associative collections, preserves keys as an object
	 * - Recursively converts nested Collections
	 *
	 * @returns Plain array or object of values
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .toArray()
	 * // → [1, 2, 3]
	 *
	 * @example
	 * collect({ a: 1, b: 2, c: 3 })
	 *     .toArray()
	 * // → { a: 1, b: 2, c: 3 }
	 *
	 * @category Finding
	 */
	toArray(): T[] {
		if (this.#ops.length > 0 && this.#arrayItems) {
			const result = this._execute();
			return result === this.#arrayItems ? [...result] : result;
		}
		const arr = this.ensureConsumed();
		if (arr) {
			return [...arr];
		}
		return Object.values(this.items);
	}

	/**
	 * The `count` method returns the total number of items in the collection.
	 *
	 * @returns Number of items
	 *
	 * @example
	 * collect([1, 2, 3, 4, 5])
	 *     .count()
	 * // → 5
	 *
	 * @see {@link countBy} - Count grouped by key
	 * @see {@link isEmpty} - Check if empty
	 *
	 * @category Aggregating
	 */
	count(): number {
		if (this.#ops.length > 0 && this.#arrayItems) {
			return this._execute().length;
		}
		const arr = this.ensureConsumed();
		if (arr) {
			return arr.length;
		}
		return Object.keys(this.items).length;
	}

	/**
	 * The `isEmpty` method returns `true` if the collection is empty; otherwise, `false` is returned.
	 *
	 * @returns True if collection has no items
	 *
	 * @example
	 * collect([])
	 *     .isEmpty()
	 * // → true
	 *
	 * @example Non-empty:
	 * collect([1, 2, 3])
	 *     .isEmpty()
	 * // → false
	 *
	 * @example With objects:
	 * collect({})
	 *     .isEmpty()
	 * // → true
	 *
	 * @see {@link isNotEmpty} - Inverse check
	 * @see {@link count} - Get number of items
	 * @see {@link whenEmpty} - Execute callback when empty
	 *
	 * @category Checking
	 */
	isEmpty(): boolean {
		return this.count() === 0;
	}

	/**
	 * The `isNotEmpty` method returns `true` if the collection is not empty; otherwise, `false` is returned.
	 *
	 * @returns True if collection has items
	 *
	 * @example
	 * collect([1, 2, 3])
	 *     .isNotEmpty()
	 * // → true
	 *
	 * @example Empty:
	 * collect([])
	 *     .isNotEmpty()
	 * // → false
	 *
	 * @see {@link isEmpty} - Inverse check
	 * @see {@link count} - Get number of items
	 * @see {@link whenNotEmpty} - Execute callback when not empty
	 *
	 * @category Checking
	 */
	isNotEmpty(): boolean {
		return this.count() > 0;
	}

	/**
	 * Make the collection iterable.
	 */
	*[Symbol.iterator](): Iterator<T> {
		if (this.#ops.length > 0 && this.#arrayItems) {
			yield* this._execute();
			return;
		}
		const arr = this.ensureConsumed();
		if (arr) {
			yield* arr;
		} else {
			yield* Object.values(this.items);
		}
	}

	/**
	 * The `toJson` method converts the collection into a JSON serialized string.
	 *
	 * @returns JSON string representation
	 *
	 * @example
	 * collect({ name: 'Taylor', age: 25 })
	 *     .toJson()
	 * // → '{"name":"Taylor","age":25}'
	 *
	 * @example With array:
	 * collect([1, 2, 3])
	 *     .toJson()
	 * // → '[1,2,3]'
	 *
	 * @see {@link toPrettyJson} - Format with indentation
	 * @see {@link all} - Get raw items
	 *
	 * @category Finding
	 */
	toJson(spaces?: number): string {
		return JSON.stringify(this.all(), null, spaces);
	}
}

export { collectionMacros };
