/**
 * LazyCollection - Pure proxy-based lazy evaluation with self-describing dispatch.
 *
 * Methods carry their dispatch behavior via [DISPATCH] symbol:
 * - lazy: streams through an iterator transform
 * - queue: stored for replay on materialize
 * - trait: calls fn with proxy as this
 * - terminal: materializes then calls fn
 */

import type { Collection } from './api.ts';
import { DISPATCH, hasDispatch, type LazySink, type LazyStage, type LazyTransform } from './method.ts';
import type { CollectInput, CollectionKind } from './types.ts';

type CollectFn<T> = (items: CollectInput<T>) => CoreCollection<T, CollectionKind>;

/**
 * Methods a LazyCollection streams item by item. They return another lazy
 * collection; every other Collection method is available through the proxy
 * (queued chainable methods, or materialise-and-call for terminal ones).
 */
export interface LazyCollectionMethods<T> {
	map<U>(callback: (value: T, key: number) => U): ProxiedLazyCollection<U>;
	filter<S extends T>(callback: (value: T, key: number) => value is S): ProxiedLazyCollection<S>;
	filter(callback?: (value: T, key: number) => boolean): ProxiedLazyCollection<T>;
	reject(callback: (value: T, key: number) => boolean): ProxiedLazyCollection<T>;
	take(limit: number): ProxiedLazyCollection<T>;
	skip(count: number): ProxiedLazyCollection<T>;
	takeWhile(value: T | ((value: T, key: number) => boolean)): ProxiedLazyCollection<T>;
	takeUntil(value: T | ((value: T, key: number) => boolean)): ProxiedLazyCollection<T>;
	skipWhile(value: T | ((value: T, key: number) => boolean)): ProxiedLazyCollection<T>;
	skipUntil(value: T | ((value: T, key: number) => boolean)): ProxiedLazyCollection<T>;
	flatMap<U>(callback: (value: T, key: number) => U | readonly U[]): ProxiedLazyCollection<U>;
	chunk(size: number): ProxiedLazyCollection<T[]>;
}

/** A LazyCollection with the full Collection API available through its proxy, and your lazy macros. */
export type ProxiedLazyCollection<T> = LazyCollection<T> &
	Omit<Collection<T>, keyof LazyCollection<T>> &
	LazyCollectionMacros<T>;

/**
 * User-defined lazy macros. Extend via module augmentation:
 * `declare module 'collect-ts' { interface LazyCollectionMacros<_T> { ... } }`
 *
 * It starts empty, so a misspelled method on a lazy collection stays an error.
 */
// biome-ignore lint/suspicious/noEmptyInterface: filled by module augmentation
export interface LazyCollectionMacros<_T> {}

/** Async counterpart of {@link LazyCollectionMethods}. */
export interface AsyncLazyCollectionMethods<T> {
	map<U>(callback: (value: T, key: number) => U): ProxiedAsyncLazyCollection<U>;
	filter<S extends T>(callback: (value: T, key: number) => value is S): ProxiedAsyncLazyCollection<S>;
	filter(callback?: (value: T, key: number) => boolean): ProxiedAsyncLazyCollection<T>;
	reject(callback: (value: T, key: number) => boolean): ProxiedAsyncLazyCollection<T>;
	take(limit: number): ProxiedAsyncLazyCollection<T>;
	skip(count: number): ProxiedAsyncLazyCollection<T>;
	takeWhile(value: T | ((value: T, key: number) => boolean)): ProxiedAsyncLazyCollection<T>;
	takeUntil(value: T | ((value: T, key: number) => boolean)): ProxiedAsyncLazyCollection<T>;
	skipWhile(value: T | ((value: T, key: number) => boolean)): ProxiedAsyncLazyCollection<T>;
	skipUntil(value: T | ((value: T, key: number) => boolean)): ProxiedAsyncLazyCollection<T>;
	flatMap<U>(callback: (value: T, key: number) => U | readonly U[]): ProxiedAsyncLazyCollection<U>;
	chunk(size: number): ProxiedAsyncLazyCollection<T[]>;
	flatten(depth?: number): ProxiedAsyncLazyCollection<unknown>;
}

/**
 * Every other Collection method on an async lazy collection: chainable methods
 * stay async lazy, terminal methods resolve to their value.
 */
export type AsyncDelegated<T> = {
	// flatten's depth overloads recurse without end when mapped; it is declared in AsyncLazyCollectionMethods
	[K in Exclude<keyof Collection<T>, 'flatten'>]: AsyncMember<Collection<T>[K]>;
};

type AsyncMember<M> = M extends (...args: infer A) => infer R
	? [OverloadUnion<M>] extends [never]
		? (...args: A) => AsyncReturn<R>
		: UnionToIntersection<Asyncify<OverloadUnion<M>>>
	: Promise<M>;

type AsyncReturn<R> = R extends CoreCollection<infer U, CollectionKind> ? ProxiedAsyncLazyCollection<U> : Promise<R>;

/** Up to four overloads of F as [parameters, return] pairs (repeats fill the rest). */
type OverloadUnion<F> = F extends {
	(...args: infer A1): infer R1;
	(...args: infer A2): infer R2;
	(...args: infer A3): infer R3;
	(...args: infer A4): infer R4;
}
	? [A1, R1] | [A2, R2] | [A3, R3] | [A4, R4]
	: never;

type Asyncify<P> = P extends [infer A extends unknown[], infer R] ? (...args: A) => AsyncReturn<R> : never;

type UnionToIntersection<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void ? I : never;

/** An AsyncLazyCollection with the full Collection API available through its proxy. */
export type ProxiedAsyncLazyCollection<T> = AsyncLazyCollectionProxy<T> & AsyncCollectionMacros<T>;

// An interface (not an alias) so the self-reference through chained methods resolves lazily.
export interface AsyncLazyCollectionProxy<T>
	extends AsyncLazyCollection<T>,
		Omit<AsyncDelegated<T>, keyof AsyncLazyCollection<T>> {}

export type GeneratorFactory<T> = () => Generator<T>;
export type AsyncGeneratorFactory<T> = () => AsyncGenerator<T>;

/**
 * User-defined async macros. Extend via module augmentation:
 * `declare module 'collect-ts' { interface AsyncCollectionMacros<_T> { ... } }`
 */
export interface AsyncCollectionMacros<_T> {
	readonly [key: string]: ((...args: never[]) => unknown) | undefined;
}

// =============================================================================
// Queued operation - function + args (no strings!)
// =============================================================================

/** A queued Collection method, replayed with the collection as `this`. */
type QueuedFn = (this: unknown, ...args: unknown[]) => unknown;

interface QueuedOp {
	fn: QueuedFn;
	args: unknown[];
}

// =============================================================================
// LazyCollection
// =============================================================================

const lazyMacros = new Map<string, (...args: unknown[]) => unknown>();

/** Bounds of the generator functions LazyCollection.range() creates, for the push loop. */
const rangeSources = new WeakMap<object, [from: number, to: number]>();

// Streaming methods are dispatched through the proxy and typed through this merge.
export interface LazyCollection<T> extends LazyCollectionMethods<T> {}

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: see the interface above
export class LazyCollection<T> implements Iterable<T> {
	readonly #source: Iterable<T> | (() => Generator<T>);
	readonly #lazyOps: Array<LazyTransform>;
	readonly #queuedOps: QueuedOp[];
	#collectFn: CollectFn<unknown> | null;
	#cache: T[] | null = null;

	constructor(
		source: Iterable<T> | (() => Generator<T>),
		lazyOps: Array<LazyTransform> = [],
		queuedOps: QueuedOp[] = [],
		collectFn: CollectFn<unknown> | null = null,
	) {
		this.#source = source;
		this.#lazyOps = lazyOps;
		this.#queuedOps = queuedOps;
		this.#collectFn = collectFn;
	}

	setCollectFn(fn: CollectFn<T>): this {
		this.#collectFn = fn as CollectFn<unknown>;
		return this;
	}

	getCollectFn(): CollectFn<T> | null {
		return this.#collectFn as CollectFn<T> | null;
	}

	// === Dispatch Primitives ===

	/** Wrap and add a lazy transform, return new proxied lazy */
	// biome-ignore lint/suspicious/noExplicitAny: transform may change item type
	_wrapAndAddLazy(transform: LazyTransform): any {
		return wrapLazy(
			new LazyCollection(
				this.#source as Iterable<unknown>,
				[...this.#lazyOps, transform],
				this.#queuedOps,
				this.#collectFn,
			),
		);
	}

	/** Wrap and queue an operation, return new proxied lazy */
	// biome-ignore lint/suspicious/noExplicitAny: queued ops may change item type
	_wrapAndQueue(fn: QueuedFn, args: unknown[]): any {
		return wrapLazy(
			new LazyCollection(
				this.#source as Iterable<unknown>,
				this.#lazyOps,
				[...this.#queuedOps, { fn, args }],
				this.#collectFn,
			),
		);
	}

	/** Materialize to Collection for terminal operations */
	_materialize(): CoreCollection<T, 'array'> {
		return this.collect();
	}

	// === Internal helpers ===

	/** Apply lazy transforms to source */
	/**
	 * Push every value through the lazy ops into `sink`, as one loop over the source,
	 * until the sink or an op returns false. Returns false (and does nothing) when an op
	 * has no push form, or queued ops need a materialised collection first.
	 */
	#push(sink: LazySink): boolean {
		if (this.#cache || this.#queuedOps.length > 0) return false;
		const ops = this.#lazyOps;
		const stages: LazyStage[] = [];
		for (let i = 0; i < ops.length; i++) {
			const stage = ops[i].stage;
			if (!stage) return false;
			stages.push(stage);
		}
		let head = sink;
		for (let i = stages.length - 1; i >= 0; i--) head = stages[i](head);

		const range = typeof this.#source === 'function' ? rangeSources.get(this.#source) : undefined;
		if (range) {
			// The same numbers the range generator yields, without the generator
			const [from, to] = range;
			const step = from <= to ? 1 : -1;
			for (let i = from; step > 0 ? i <= to : i >= to; i += step) {
				if (!head(i)) break;
			}
			return true;
		}

		const source = typeof this.#source === 'function' ? this.#source() : this.#source;
		if (Array.isArray(source)) {
			for (let i = 0; i < source.length; i++) {
				if (!head(source[i])) break;
			}
		} else {
			for (const value of source) {
				if (!head(value)) break;
			}
		}
		return true;
	}

	/** All values after the lazy ops (not the queued ones), as a new array. */
	#lazyValues(): T[] {
		const values: T[] = [];
		const pushed = this.#push((value) => {
			values.push(value as T);
			return true;
		});
		return pushed ? values : [...this.#applyLazyOps()];
	}

	#applyLazyOps(): Iterable<T> {
		let current: Iterable<unknown> = typeof this.#source === 'function' ? this.#source() : this.#source;
		for (const transform of this.#lazyOps) {
			current = transform(current);
		}
		return current as Iterable<T>;
	}

	/** Materialize: apply lazy ops then replay queued ops */
	collect(): Collection<T> {
		if (!this.#collectFn) {
			throw new Error('LazyCollection: collectFn not set. Use collect(items).lazy()');
		}

		// Apply lazy ops first
		const items = this.#lazyValues();

		// Create collection and replay queued operations
		let result: unknown = this.#collectFn(items);
		for (const op of this.#queuedOps) {
			result = op.fn.apply(result, op.args);
		}
		return result as Collection<T>;
	}

	*[Symbol.iterator](): Generator<T> {
		if (this.#cache) {
			yield* this.#cache;
			return;
		}

		// If we have queued (non-lazy) ops, must materialize
		if (this.#queuedOps.length > 0) {
			const collection = this.collect();
			const items = collection.getArrayItems?.() ?? Object.values(collection.getItems?.() ?? {});
			yield* items as T[];
			return;
		}

		// Pure lazy path - just chain transforms
		yield* this.#applyLazyOps();
	}

	toArray(): T[] {
		if (this.#cache || this.#queuedOps.length > 0) return [...this];
		return this.#lazyValues();
	}

	all(): T[] {
		return this.toArray();
	}

	count(): number {
		return this.toArray().length;
	}

	first(callback?: (item: T, index: number) => boolean): T | undefined {
		// Straight over an array source when there is nothing to apply
		const source = this.#source;
		if (Array.isArray(source) && this.#lazyOps.length === 0 && this.#queuedOps.length === 0 && !this.#cache) {
			for (let k = 0; k < source.length; k++) {
				if (!callback || callback(source[k], k)) return source[k];
			}
			return undefined;
		}

		let i = 0;
		let found: T | undefined;
		const pushed = this.#push((value) => {
			if (callback && !callback(value as T, i++)) return true;
			found = value as T;
			return false;
		});
		if (pushed) return found;

		for (const item of this) {
			if (!callback || callback(item, i++)) return item;
		}
		return undefined;
	}

	/** Iterate over items, stop if callback returns false */
	each(callback: (item: T, index: number) => unknown): this {
		let i = 0;
		if (this.#push((value) => callback(value as T, i++) !== false)) return this;

		for (const item of this) {
			if (callback(item, i++) === false) break;
		}
		return this;
	}

	/** Tap into the collection without modifying it */
	tap(callback: (collection: this) => unknown): this {
		callback(this);
		return this;
	}

	/** Get entries as [index, value] pairs */
	entries(): IterableIterator<[number, T]> {
		const self = this;
		return (function* () {
			let i = 0;
			for (const item of self) {
				yield [i++, item] as [number, T];
			}
		})();
	}

	isEmpty(): boolean {
		return this.first() === undefined;
	}

	isNotEmpty(): boolean {
		return !this.isEmpty();
	}

	/** Cache results for reuse with persistent iterator */
	remember(): ProxiedLazyCollection<T> {
		const cache: T[] = [];
		const sourceIterator = this[Symbol.iterator]();
		let exhausted = false;

		const remembered = new LazyCollection<T>(
			function* () {
				let index = 0;
				while (true) {
					if (index < cache.length) {
						yield cache[index++];
					} else if (!exhausted) {
						const next = sourceIterator.next();
						if (next.done) {
							exhausted = true;
							return;
						}
						cache.push(next.value);
						index++;
						yield next.value;
					} else {
						return;
					}
				}
			},
			[],
			[],
			this.#collectFn,
		);
		return wrapLazy(remembered);
	}

	/** Take until timeout - accepts Date or seconds */
	takeUntilTimeout(deadline: Date | number): ProxiedLazyCollection<T> {
		const endTime = deadline instanceof Date ? deadline.getTime() : Date.now() + deadline * 1000;
		const parent = this;
		return wrapLazy(
			new LazyCollection<T>(
				function* () {
					for (const item of parent) {
						if (Date.now() >= endTime) break;
						yield item;
					}
				},
				[],
				[],
				this.#collectFn,
			),
		);
	}

	/** Tap each item as it passes through */
	tapEach(fn: (item: T) => void): ProxiedLazyCollection<T> {
		const parent = this;
		return wrapLazy(
			new LazyCollection<T>(
				function* () {
					for (const item of parent) {
						fn(item);
						yield item;
					}
				},
				[],
				[],
				this.#collectFn,
			),
		);
	}

	/** Call a heartbeat callback periodically */
	withHeartbeat(interval: number, callback: () => void): ProxiedLazyCollection<T> {
		const parent = this;
		return wrapLazy(
			new LazyCollection<T>(
				function* () {
					let lastCall = Date.now();
					for (const item of parent) {
						const now = Date.now();
						if (interval === 0 || now - lastCall >= interval * 1000) {
							callback();
							lastCall = now;
						}
						yield item;
					}
				},
				[],
				[],
				this.#collectFn,
			),
		);
	}

	/** Convert to async with throttling */
	throttle(seconds: number): ProxiedAsyncLazyCollection<T> {
		const items = this;
		const ac = new AsyncLazyCollection<T>(
			function* () {
				yield* items;
			},
			[],
			[],
			seconds * 1000,
			this.#collectFn,
		);
		return wrapAsync(ac);
	}

	// Macro system
	static macro(name: string, fn: (...args: never[]) => unknown): void {
		lazyMacros.set(name, fn as (...args: unknown[]) => unknown);
	}

	static hasMacro(name: string): boolean {
		return lazyMacros.has(name);
	}

	static getMacro(name: string): ((...args: unknown[]) => unknown) | undefined {
		return lazyMacros.get(name);
	}

	static flushMacros(): void {
		lazyMacros.clear();
	}

	// Static factories
	/** Create a lazy collection from an iterable or a generator function. */
	static make<U>(source: Iterable<U> | (() => Generator<U>)): ProxiedLazyCollection<U> {
		return lazy(source);
	}

	static range(from: number, to: number): ProxiedLazyCollection<number> {
		const step = from <= to ? 1 : -1;
		const source = function* () {
			for (let i = from; step > 0 ? i <= to : i >= to; i += step) yield i;
		};
		rangeSources.set(source, [from, to]);
		const lc = new LazyCollection<number>(source);
		if (globalCollectFn) lc.setCollectFn(globalCollectFn as CollectFn<number>);
		return wrapLazy(lc);
	}

	/** Without a callback, `U` stays `number`: the items are 1 to n. */
	static times<U = number>(n: number, cb?: (i: number) => U): ProxiedLazyCollection<U> {
		const lc = new LazyCollection<unknown>(function* () {
			for (let i = 1; i <= n; i++) yield cb ? cb(i) : i;
		});
		if (globalCollectFn) lc.setCollectFn(globalCollectFn as CollectFn<unknown>);
		return wrapLazy(lc) as unknown as ProxiedLazyCollection<U>;
	}

	static empty<U>(): ProxiedLazyCollection<U> {
		const lc = new LazyCollection<U>([]);
		if (globalCollectFn) lc.setCollectFn(globalCollectFn as CollectFn<U>);
		return wrapLazy(lc);
	}
}

// =============================================================================
// AsyncLazyCollection
// =============================================================================

const asyncMacros = new Map<string, (...args: unknown[]) => unknown>();

// Streaming methods are dispatched through the proxy and typed through this merge.
export interface AsyncLazyCollection<T> extends AsyncLazyCollectionMethods<T> {}

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: see the interface above
export class AsyncLazyCollection<T> implements AsyncIterable<T> {
	readonly #source: Iterable<T> | AsyncIterable<T> | (() => Generator<T>) | (() => AsyncGenerator<T>);
	readonly #lazyOps: Array<LazyTransform>;
	readonly #queuedOps: QueuedOp[];
	readonly #delayMs: number;
	#collectFn: CollectFn<unknown> | null;

	constructor(
		source: Iterable<T> | AsyncIterable<T> | (() => Generator<T>) | (() => AsyncGenerator<T>),
		lazyOps: Array<LazyTransform> = [],
		queuedOps: QueuedOp[] = [],
		delayMs = 0,
		collectFn: CollectFn<unknown> | null = null,
	) {
		this.#source = source;
		this.#lazyOps = lazyOps;
		this.#queuedOps = queuedOps;
		this.#delayMs = delayMs;
		this.#collectFn = collectFn;
	}

	setCollectFn(fn: CollectFn<T>): this {
		this.#collectFn = fn as CollectFn<unknown>;
		return this;
	}

	// === Dispatch Primitives ===

	// biome-ignore lint/suspicious/noExplicitAny: transform may change item type
	_wrapAndAddLazy(transform: LazyTransform): any {
		return wrapAsync(
			new AsyncLazyCollection(
				this.#source as Iterable<unknown>,
				[...this.#lazyOps, transform],
				this.#queuedOps,
				this.#delayMs,
				this.#collectFn,
			),
		);
	}

	// biome-ignore lint/suspicious/noExplicitAny: queued ops may change item type
	_wrapAndQueue(fn: QueuedFn, args: unknown[]): any {
		return wrapAsync(
			new AsyncLazyCollection(
				this.#source,
				this.#lazyOps,
				[...this.#queuedOps, { fn, args }],
				this.#delayMs,
				this.#collectFn,
			),
		);
	}

	async _materialize(): Promise<CoreCollection<T, 'array'>> {
		return this.collect();
	}

	async *[Symbol.asyncIterator](): AsyncGenerator<T> {
		// For sync sources with only lazy ops (no queued), stream with short-circuit
		if (this.#queuedOps.length === 0 && !(Symbol.asyncIterator in (this.#source as object))) {
			let sourceIterable: Iterable<T>;
			if (typeof this.#source === 'function') {
				const gen = this.#source();
				if (!(Symbol.asyncIterator in gen)) {
					sourceIterable = gen as Generator<T>;
				} else {
					sourceIterable = null as unknown as Iterable<T>;
				}
			} else {
				sourceIterable = this.#source as Iterable<T>;
			}

			if (sourceIterable) {
				let current: Iterable<unknown> = sourceIterable;
				for (const transform of this.#lazyOps) {
					current = transform(current);
				}
				for (const item of current as Iterable<T>) {
					if (this.#delayMs > 0) await new Promise((r) => setTimeout(r, this.#delayMs));
					yield item;
				}
				return;
			}
		}

		// For async sources or queued ops, gather all items first
		const items: T[] = [];
		if (Symbol.asyncIterator in (this.#source as object)) {
			for await (const item of this.#source as AsyncIterable<T>) items.push(item);
		} else if (typeof this.#source === 'function') {
			const gen = this.#source();
			if (Symbol.asyncIterator in gen) {
				for await (const item of gen as AsyncGenerator<T>) items.push(item);
			} else {
				for (const item of gen as Generator<T>) items.push(item);
			}
		} else {
			for (const item of this.#source as Iterable<T>) items.push(item);
		}

		// Apply lazy transforms
		let current: Iterable<unknown> = items;
		for (const transform of this.#lazyOps) {
			current = transform(current);
		}
		const lazyItems = [...current] as T[];

		// If no queued ops, yield directly with throttling
		if (this.#queuedOps.length === 0) {
			for (const item of lazyItems) {
				if (this.#delayMs > 0) await new Promise((r) => setTimeout(r, this.#delayMs));
				yield item;
			}
			return;
		}

		// Replay queued ops to get final collection
		if (!this.#collectFn) throw new Error('AsyncLazyCollection: collectFn not set');
		let result: unknown = this.#collectFn(lazyItems);
		for (const op of this.#queuedOps) {
			result = op.fn.apply(result, op.args);
		}

		// Extract final items
		let finalItems: T[];
		if (result && typeof result === 'object' && 'toArray' in result) {
			finalItems = (result as { toArray: () => T[] }).toArray();
		} else if (Array.isArray(result)) {
			finalItems = result;
		} else {
			finalItems = [result as T];
		}

		// Yield with optional throttling
		for (const item of finalItems) {
			if (this.#delayMs > 0) await new Promise((r) => setTimeout(r, this.#delayMs));
			yield item;
		}
	}

	async collect(): Promise<Collection<T>> {
		const items: T[] = [];
		for await (const item of this) items.push(item);
		if (!this.#collectFn) throw new Error('AsyncLazyCollection: collectFn not set');
		return this.#collectFn(items) as Collection<T>;
	}

	async toArray(): Promise<T[]> {
		const items: T[] = [];
		for await (const item of this) items.push(item);
		return items;
	}

	async all(): Promise<T[]> {
		return this.toArray();
	}

	async count(): Promise<number> {
		return (await this.toArray()).length;
	}

	async each(callback: (item: T, index: number) => unknown): Promise<ProxiedAsyncLazyCollection<T>> {
		let index = 0;
		for await (const item of this) {
			const result = callback(item, index++);
			if (result === false) break;
		}
		return wrapAsync(this);
	}

	throttle(seconds: number): ProxiedAsyncLazyCollection<T> {
		return wrapAsync(
			new AsyncLazyCollection(this.#source, this.#lazyOps, this.#queuedOps, seconds * 1000, this.#collectFn),
		);
	}

	tap(callback: (collection: ProxiedAsyncLazyCollection<T>) => unknown): ProxiedAsyncLazyCollection<T> {
		callback(wrapAsync(this));
		return wrapAsync(this);
	}

	pipe<U>(callback: (collection: ProxiedAsyncLazyCollection<T>) => U): U {
		return callback(wrapAsync(this));
	}

	when(
		condition: boolean | (() => boolean),
		callback: (collection: ProxiedAsyncLazyCollection<T>) => ProxiedAsyncLazyCollection<T>,
		fallback?: (collection: ProxiedAsyncLazyCollection<T>) => ProxiedAsyncLazyCollection<T>,
	): ProxiedAsyncLazyCollection<T> {
		const shouldRun = typeof condition === 'function' ? condition() : condition;
		if (shouldRun) return callback(wrapAsync(this));
		if (fallback) return fallback(wrapAsync(this));
		return wrapAsync(this);
	}

	unless(
		condition: boolean | (() => boolean),
		callback: (collection: ProxiedAsyncLazyCollection<T>) => ProxiedAsyncLazyCollection<T>,
		fallback?: (collection: ProxiedAsyncLazyCollection<T>) => ProxiedAsyncLazyCollection<T>,
	): ProxiedAsyncLazyCollection<T> {
		const shouldRun = typeof condition === 'function' ? condition() : condition;
		if (!shouldRun) return callback(wrapAsync(this));
		if (fallback) return fallback(wrapAsync(this));
		return wrapAsync(this);
	}

	static macro(name: string, fn: (...args: never[]) => unknown): void {
		asyncMacros.set(name, fn as (...args: unknown[]) => unknown);
	}

	static hasMacro(name: string): boolean {
		return asyncMacros.has(name);
	}

	static getMacro(name: string): ((...args: unknown[]) => unknown) | undefined {
		return asyncMacros.get(name);
	}

	static flushMacros(): void {
		asyncMacros.clear();
	}

	static range(from: number, to: number): ProxiedAsyncLazyCollection<number> {
		const step = from <= to ? 1 : -1;
		const ac = new AsyncLazyCollection<number>(function* () {
			for (let i = from; step > 0 ? i <= to : i >= to; i += step) yield i;
		});
		if (globalCollectFn) ac.setCollectFn(globalCollectFn as CollectFn<number>);
		return wrapAsync(ac);
	}

	/** Without a callback, `U` stays `number`: the items are 1 to n. */
	static times<U = number>(n: number, cb?: (i: number) => U): ProxiedAsyncLazyCollection<U> {
		const ac = new AsyncLazyCollection<unknown>(function* () {
			for (let i = 1; i <= n; i++) yield cb ? cb(i) : i;
		});
		if (globalCollectFn) ac.setCollectFn(globalCollectFn as CollectFn<unknown>);
		return wrapAsync(ac) as unknown as ProxiedAsyncLazyCollection<U>;
	}

	static empty<U>(): ProxiedAsyncLazyCollection<U> {
		const ac = new AsyncLazyCollection<U>([]);
		if (globalCollectFn) ac.setCollectFn(globalCollectFn as CollectFn<U>);
		return wrapAsync(ac);
	}

	static fromAsync<U>(source: AsyncIterable<U>): ProxiedAsyncLazyCollection<U> {
		const ac = new AsyncLazyCollection<U>(source);
		if (globalCollectFn) ac.setCollectFn(globalCollectFn as CollectFn<U>);
		return wrapAsync(ac);
	}
}

// =============================================================================
// Proxy wrappers - dispatch via [DISPATCH] symbol
// =============================================================================

const BYPASS = new Set<string | symbol>([
	'then',
	'catch',
	'finally',
	'constructor',
	'prototype',
	Symbol.iterator,
	Symbol.asyncIterator,
	Symbol.toStringTag,
]);

// Import CoreCollection directly - collect.ts handles init order
import { CoreCollection } from './Collection.ts';

function getProto(): Record<string, unknown> {
	return CoreCollection.prototype as unknown as Record<string, unknown>;
}

// The handlers are shared: each wrapped collection is only a new Proxy, not a new
// handler object and trap closure per chain step.

const lazyHandler: ProxyHandler<LazyCollection<unknown>> = {
	get(target, prop: string | symbol, receiver) {
		if (typeof prop === 'symbol' || BYPASS.has(prop)) {
			const val = Reflect.get(target, prop, receiver);
			return typeof val === 'function' ? val.bind(target) : val;
		}

		// Own methods pass through
		if (prop in target) {
			const val = Reflect.get(target, prop, receiver);
			return typeof val === 'function' ? val.bind(target) : val;
		}

		// Check for macro first
		const macro = LazyCollection.getMacro(prop);
		if (macro) {
			return (...args: unknown[]) => macro.apply(receiver, args);
		}

		// Look up method on Collection prototype
		const proto = getProto();
		const method = proto[prop];

		if (typeof method === 'function' && hasDispatch(method)) {
			return (...args: unknown[]) => method[DISPATCH](target, args, receiver);
		}

		// Terminal fallback: materialize and call
		return (...args: unknown[]) => {
			const collection = target.collect();
			const m = (collection as unknown as Record<string, unknown>)[prop];
			return typeof m === 'function' ? m.apply(collection, args) : m;
		};
	},
};

export function wrapLazy<T>(lazy: LazyCollection<T>): ProxiedLazyCollection<T> {
	return new Proxy(lazy, lazyHandler as ProxyHandler<LazyCollection<T>>) as ProxiedLazyCollection<T>;
}

const asyncHandler: ProxyHandler<AsyncLazyCollection<unknown>> = {
	get(target, prop: string | symbol, receiver) {
		if (typeof prop === 'symbol' || BYPASS.has(prop)) {
			const val = Reflect.get(target, prop, receiver);
			return typeof val === 'function' ? val.bind(target) : val;
		}

		if (prop in target) {
			const val = Reflect.get(target, prop, receiver);
			return typeof val === 'function' ? val.bind(target) : val;
		}

		const macro = AsyncLazyCollection.getMacro(prop);
		if (macro) return (...args: unknown[]) => macro.apply(receiver, args);

		// Look up method on Collection prototype
		const proto = getProto();
		const method = proto[prop];

		if (typeof method === 'function' && hasDispatch(method)) {
			return (...args: unknown[]) => method[DISPATCH](target, args, receiver);
		}

		// Terminal fallback: collect async and call
		return async (...args: unknown[]) => {
			const collection = await target.collect();
			const m = (collection as unknown as Record<string, unknown>)[prop];
			return typeof m === 'function' ? m.apply(collection, args) : m;
		};
	},
};

export function wrapAsync<T>(async_: AsyncLazyCollection<T>): ProxiedAsyncLazyCollection<T> {
	return new Proxy(async_, asyncHandler as ProxyHandler<AsyncLazyCollection<T>>) as ProxiedAsyncLazyCollection<T>;
}

// =============================================================================
// Factory functions
// =============================================================================

/** Global collect function - set by collect.ts on init */
let globalCollectFn: CollectFn<unknown> | null = null;

/** Set the global collect function (called from collect.ts) */
export function setCollectFn(fn: CollectFn<unknown>): void {
	globalCollectFn = fn;
}

export function lazy<T>(source: Iterable<T> | LazyCollection<T> | (() => Generator<T>)): ProxiedLazyCollection<T> {
	if (source instanceof LazyCollection) return wrapLazy(source);

	// Reject raw generators (they can only be iterated once)
	// A raw generator has both Symbol.iterator AND a next method
	if (
		typeof source === 'object' &&
		source !== null &&
		'next' in source &&
		typeof (source as { next?: unknown }).next === 'function'
	) {
		throw new Error(
			'Generators should not be passed directly. Use a generator function instead: collect.lazy(function* () { ... })',
		);
	}

	const lc = new LazyCollection(source);
	if (globalCollectFn) lc.setCollectFn(globalCollectFn as CollectFn<T>);
	return wrapLazy(lc);
}

export function asyncLazy<T>(
	source: Iterable<T> | AsyncIterable<T> | AsyncLazyCollection<T> | (() => Generator<T>) | (() => AsyncGenerator<T>),
): ProxiedAsyncLazyCollection<T> {
	if (source instanceof AsyncLazyCollection) return wrapAsync(source);
	const ac = new AsyncLazyCollection(source);
	if (globalCollectFn) ac.setCollectFn(globalCollectFn as CollectFn<T>);
	return wrapAsync(ac);
}

export const lazyStatics: {
	make: typeof LazyCollection.make;
	range: typeof LazyCollection.range;
	times: typeof LazyCollection.times;
	empty: typeof LazyCollection.empty;
} = {
	make: LazyCollection.make,
	range: LazyCollection.range,
	times: LazyCollection.times,
	empty: LazyCollection.empty,
};

export const asyncStatics: {
	range: typeof AsyncLazyCollection.range;
	times: typeof AsyncLazyCollection.times;
	empty: typeof AsyncLazyCollection.empty;
	fromAsync: typeof AsyncLazyCollection.fromAsync;
} = {
	range: AsyncLazyCollection.range,
	times: AsyncLazyCollection.times,
	empty: AsyncLazyCollection.empty,
	fromAsync: AsyncLazyCollection.fromAsync,
};

// Type guards
export function isLazyCollection<T = unknown>(value: unknown): value is LazyCollection<T> {
	return value instanceof LazyCollection;
}

export function isAsyncLazyCollection<T = unknown>(value: unknown): value is AsyncLazyCollection<T> {
	return value instanceof AsyncLazyCollection;
}
