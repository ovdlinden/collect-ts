/**
 * Methods that add items follow Laravel's array semantics: a list stays a list
 * only while its keys stay sequential, and an associative collection keeps its keys.
 */

import { describe, expect, it } from 'vitest';
import { collect } from '../../src/index.ts';

const list = () => collect([3, 1, 2, 1]);
const assoc = () => collect({ a: 3, b: 1, c: 2, d: 1 });

describe('put', () => {
	it('adds a string key to a list and makes it associative', () => {
		const c = list().put('z', 9);
		expect(c.isAssociative).toBe(true);
		expect(c.all()).toEqual({ 0: 3, 1: 1, 2: 2, 3: 1, z: 9 });
		expect(c.get('z')).toBe(9);
	});

	it('adds a key to an empty list', () => {
		expect(collect<number>([]).put('z', 9).all()).toEqual({ z: 9 });
	});

	it('keeps a list when the index overwrites an item', () => {
		const c = list().put(1, 9);
		expect(c.isAssociative).toBe(false);
		expect(c.all()).toEqual([3, 9, 2, 1]);
	});

	it('keeps a list when the index appends at the end', () => {
		expect(list().put(4, 9).all()).toEqual([3, 1, 2, 1, 9]);
		expect(list().put('4', 9).all()).toEqual([3, 1, 2, 1, 9]);
	});

	it('makes a list associative when the index leaves a gap', () => {
		const c = list().put(10, 9);
		expect(c.isAssociative).toBe(true);
		expect(c.all()).toEqual({ 0: 3, 1: 1, 2: 2, 3: 1, 10: 9 });
	});

	it('sets keys on an associative collection', () => {
		expect(assoc().put('a', 0).put('z', 9).all()).toEqual({ a: 0, b: 1, c: 2, d: 1, z: 9 });
	});

	it('keeps keyed reads in step with the list after a change', () => {
		const c = list();
		expect(c.has(4)).toBe(false);
		c.put(4, 9);
		expect(c.get(4)).toBe(9);
		expect(c.has(4)).toBe(true);
	});

	it('stores a key on a generator-backed collection', () => {
		const c = collect<number>(function* () {
			yield 1;
			yield 2;
		}).put('z', 9);
		expect(c.all()).toEqual({ 0: 1, 1: 2, z: 9 });
	});
});

describe('push', () => {
	it('keeps keyed reads in step with the list', () => {
		const c = collect([1, 2]);
		expect(c.get(2)).toBeUndefined();
		c.push(3);
		expect(c.get(2)).toBe(3);
	});

	it('appends after the highest integer key on an associative collection', () => {
		expect(collect({ a: 1, 5: 2 }).push(3).all()).toEqual({ a: 1, 5: 2, 6: 3 });
	});
});

describe('prepend', () => {
	it('prepends to a list without a key', () => {
		expect(list().prepend(0).all()).toEqual([0, 3, 1, 2, 1]);
	});

	it('keeps string keys and puts the value at 0 without a key', () => {
		expect(assoc().prepend(0).all()).toEqual({ 0: 0, a: 3, b: 1, c: 2, d: 1 });
	});

	it('renumbers integer keys without a key, like array_unshift', () => {
		const c = collect({ 0: 'x', a: 'y', 5: 'z' }).prepend('w');
		expect(c.all()).toEqual({ 0: 'w', 1: 'x', 2: 'z', a: 'y' });
	});

	it('adds the key to a list and makes it associative', () => {
		const c = list().prepend(0, 'z');
		expect(c.isAssociative).toBe(true);
		expect(c.get('z')).toBe(0);
		expect(c.all()).toEqual({ 0: 3, 1: 1, 2: 2, 3: 1, z: 0 });
	});

	it('puts a string key first on an associative collection', () => {
		const c = collect({ b: 2, c: 3 }).prepend(1, 'a');
		expect(c.keys().all()).toEqual(['a', 'b', 'c']);
	});

	it('moves an existing key to the front with the new value', () => {
		const c = collect({ a: 1, b: 2 }).prepend(9, 'b');
		expect(c.keys().all()).toEqual(['b', 'a']);
		expect(c.get('b')).toBe(9);
	});
});

describe('getOrPut', () => {
	it('stores a missing key on a list', () => {
		const c = list();
		expect(c.getOrPut('q', 1)).toBe(1);
		expect(c.all()).toEqual({ 0: 3, 1: 1, 2: 2, 3: 1, q: 1 });
		expect(c.getOrPut('q', 2)).toBe(1);
	});

	it('appends a missing next index on a list', () => {
		const c = list();
		expect(c.getOrPut(4, () => 9)).toBe(9);
		expect(c.all()).toEqual([3, 1, 2, 1, 9]);
	});

	it('returns an existing item without storing', () => {
		const c = list();
		expect(c.getOrPut(0, 9)).toBe(3);
		expect(c.all()).toEqual([3, 1, 2, 1]);
	});
});

describe('concat', () => {
	it('appends values to a list', () => {
		expect(list().concat([9, 8]).all()).toEqual([3, 1, 2, 1, 9, 8]);
	});

	it('keeps the keys of an associative collection and pushes the new values', () => {
		const c = assoc().concat([9, 8]);
		expect(c.isAssociative).toBe(true);
		expect(c.all()).toEqual({ a: 3, b: 1, c: 2, d: 1, 0: 9, 1: 8 });
	});

	it('continues after the highest integer key', () => {
		expect(
			collect({ a: 1, 4: 2 })
				.concat(collect({ x: 7 }))
				.all(),
		).toEqual({ a: 1, 4: 2, 5: 7 });
	});

	it('leaves the original untouched', () => {
		const c = assoc();
		c.concat([9]);
		expect(c.all()).toEqual({ a: 3, b: 1, c: 2, d: 1 });
	});
});

describe('collapseWithKeys', () => {
	it('merges nested lists by index, later items winning', () => {
		const c = collect<unknown>([[1, 2], [3, [4, 5]], 6]).collapseWithKeys();
		expect(c.isAssociative).toBe(false);
		expect(c.all()).toEqual([3, [4, 5]]);
	});

	it('merges objects and collections keeping their keys', () => {
		const c = collect<unknown>([{ a: 1, b: 2 }, collect({ b: 3, c: 4 }), 'skip']).collapseWithKeys();
		expect(c.all()).toEqual({ a: 1, b: 3, c: 4 });
	});

	it('mixes lists and objects into an associative result', () => {
		expect(
			collect<unknown>([['x'], { 0: 'y', k: 'z' }])
				.collapseWithKeys()
				.all(),
		).toEqual({ 0: 'y', k: 'z' });
	});

	it('returns an empty collection when nothing can be merged', () => {
		expect(collect([1, 2]).collapseWithKeys().count()).toBe(0);
		expect(collect([]).collapseWithKeys().count()).toBe(0);
	});
});
