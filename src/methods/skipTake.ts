/**
 * skipUntil/skipWhile/takeUntil/takeWhile methods - conditional iteration.
 */

import type { CollectionKind, CoreCollection, MethodDefinition } from '#core';
import { lazy } from '#core/method.ts';

function useAsCallable<T>(value: unknown): value is (value: T, key: string) => boolean {
	return typeof value === 'function';
}

export const skipUntilMethod: MethodDefinition<'skipUntil'> = {
	name: 'skipUntil',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy((value: unknown) => {
		const callback =
			typeof value === 'function'
				? (value as (item: unknown, key: number) => boolean)
				: (item: unknown) => item === value;
		return function* (source: Iterable<unknown>) {
			let skipping = true;
			let index = 0;
			for (const item of source) {
				if (skipping && !callback(item, index++)) continue;
				skipping = false;
				yield item;
			}
		};
	})(function skipUntil<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: string) => boolean),
	): CoreCollection<T, CK> {
		const callback = useAsCallable<T>(value) ? value : (v: T) => v === value;
		const arr = this.getArrayItems();

		if (arr !== null) {
			let startIdx = arr.length;
			for (let i = 0; i < arr.length; i++) {
				if (callback(arr[i], String(i))) {
					startIdx = i;
					break;
				}
			}
			return this.newInstance(arr.slice(startIdx)) as CoreCollection<T, CK>;
		}

		let skipping = true;
		const result: Record<string, T> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			if (skipping && callback(item, key)) {
				skipping = false;
			}
			if (!skipping) {
				result[key] = item;
			}
		}
		return this.newInstance(result, true) as CoreCollection<T, CK>;
	}),
};

export const skipWhileMethod: MethodDefinition<'skipWhile'> = {
	name: 'skipWhile',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy((value: unknown) => {
		const callback =
			typeof value === 'function'
				? (value as (item: unknown, key: number) => boolean)
				: (item: unknown) => item === value;
		return function* (source: Iterable<unknown>) {
			let skipping = true;
			let index = 0;
			for (const item of source) {
				if (skipping && callback(item, index++)) continue;
				skipping = false;
				yield item;
			}
		};
	})(function skipWhile<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: string) => boolean),
	): CoreCollection<T, CK> {
		const callback = useAsCallable<T>(value) ? value : (v: T) => v === value;
		const arr = this.getArrayItems();

		if (arr !== null) {
			let startIdx = arr.length;
			for (let i = 0; i < arr.length; i++) {
				if (!callback(arr[i], String(i))) {
					startIdx = i;
					break;
				}
			}
			return this.newInstance(arr.slice(startIdx)) as CoreCollection<T, CK>;
		}

		let skipping = true;
		const result: Record<string, T> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			if (skipping && !callback(item, key)) {
				skipping = false;
			}
			if (!skipping) {
				result[key] = item;
			}
		}
		return this.newInstance(result, true) as CoreCollection<T, CK>;
	}),
};

export const takeUntilMethod: MethodDefinition<'takeUntil'> = {
	name: 'takeUntil',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy((value: unknown) => {
		const callback =
			typeof value === 'function'
				? (value as (item: unknown, key: number) => boolean)
				: (item: unknown) => item === value;
		return function* (source: Iterable<unknown>) {
			let index = 0;
			for (const item of source) {
				if (callback(item, index++)) return;
				yield item;
			}
		};
	})(function takeUntil<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: string) => boolean),
	): CoreCollection<T, CK> {
		const callback = useAsCallable<T>(value) ? value : (v: T) => v === value;
		const arr = this.getArrayItems();

		if (arr !== null) {
			const result: T[] = [];
			for (let i = 0; i < arr.length; i++) {
				if (callback(arr[i], String(i))) break;
				result.push(arr[i]);
			}
			return this.newInstance(result) as CoreCollection<T, CK>;
		}

		const result: Record<string, T> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			if (callback(item, key)) break;
			result[key] = item;
		}
		return this.newInstance(result, true) as CoreCollection<T, CK>;
	}),
};

export const takeWhileMethod: MethodDefinition<'takeWhile'> = {
	name: 'takeWhile',
	chainable: true,
	// LazyCollection streams this through the transform instead of materialising
	fn: /* @__PURE__ */ lazy((value: unknown) => {
		const callback =
			typeof value === 'function'
				? (value as (item: unknown, key: number) => boolean)
				: (item: unknown) => item === value;
		return function* (source: Iterable<unknown>) {
			let index = 0;
			for (const item of source) {
				if (!callback(item, index++)) return;
				yield item;
			}
		};
	})(function takeWhile<T, CK extends CollectionKind>(
		this: CoreCollection<T, CK>,
		value: T | ((value: T, key: string) => boolean),
	): CoreCollection<T, CK> {
		const callback = useAsCallable<T>(value) ? value : (v: T) => v === value;
		const arr = this.getArrayItems();

		if (arr !== null) {
			const result: T[] = [];
			for (let i = 0; i < arr.length; i++) {
				if (!callback(arr[i], String(i))) break;
				result.push(arr[i]);
			}
			return this.newInstance(result) as CoreCollection<T, CK>;
		}

		const result: Record<string, T> = {};
		for (const [key, item] of Object.entries(this.getItems())) {
			if (!callback(item, key)) break;
			result[key] = item;
		}
		return this.newInstance(result, true) as CoreCollection<T, CK>;
	}),
};
