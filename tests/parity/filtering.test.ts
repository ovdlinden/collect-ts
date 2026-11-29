/**
 * Filtering methods on associative collections keep their keys, like Laravel;
 * on lists they re-index.
 */

import { describe, expect, it } from 'vitest';
import { collect } from '../../src/index.ts';

const nums = () => collect({ a: 3, b: 1, c: 2, d: 1 });

const users = () =>
	collect({
		x: { id: 1, name: 'Ann', role: 'admin', age: 30, email: 'ann@example.com' },
		y: { id: 2, name: 'Bob', role: 'user', age: 25, email: null as string | null },
		z: { id: 3, name: 'Cid', role: 'user', age: 35, email: 'cid@example.com' },
	});

const list = () =>
	collect([
		{ id: 1, name: 'Ann', role: 'admin', age: 30 },
		{ id: 2, name: 'Bob', role: 'user', age: 25 },
		{ id: 3, name: 'Cid', role: 'user', age: 35 },
	]);

const keysOf = (c: { keys(): { all(): unknown } }) => c.keys().all();

describe('where filters keep keys on associative collections', () => {
	it('where with a value', () => {
		const result = users().where('role', 'user');
		expect(result.isAssociative).toBe(true);
		expect(keysOf(result)).toEqual(['y', 'z']);
	});

	it('where with an operator', () => {
		expect(keysOf(users().where('age', '>', 26))).toEqual(['x', 'z']);
	});

	it('where with a dot path', () => {
		const nested = collect({ p: { user: { role: 'admin' } }, q: { user: { role: 'user' } } });
		expect(keysOf(nested.where('user.role', 'user'))).toEqual(['q']);
	});

	it('whereStrict', () => {
		expect(keysOf(users().whereStrict('age', 25))).toEqual(['y']);
		expect(users().whereStrict('age', '25').isEmpty()).toBe(true);
	});

	it('whereIn and whereNotIn', () => {
		expect(keysOf(users().whereIn('id', [1, 3]))).toEqual(['x', 'z']);
		expect(keysOf(users().whereNotIn('id', [1, 3]))).toEqual(['y']);
	});

	it('whereIn compares loosely, whereInStrict strictly', () => {
		expect(keysOf(users().whereIn('id', ['2']))).toEqual(['y']);
		expect(users().whereInStrict('id', ['2']).isEmpty()).toBe(true);
		expect(keysOf(users().whereInStrict('id', [2]))).toEqual(['y']);
	});

	it('whereNotInStrict', () => {
		expect(keysOf(users().whereNotInStrict('id', ['2']))).toEqual(['x', 'y', 'z']);
		expect(keysOf(users().whereNotInStrict('id', [2]))).toEqual(['x', 'z']);
	});

	it('whereNull and whereNotNull', () => {
		expect(keysOf(users().whereNull('email'))).toEqual(['y']);
		expect(keysOf(users().whereNotNull('email'))).toEqual(['x', 'z']);
		expect(collect({ a: 1, b: null, c: undefined }).whereNull().all()).toEqual({ b: null, c: undefined });
		expect(collect({ a: 1, b: null }).whereNotNull().all()).toEqual({ a: 1 });
	});

	it('whereBetween and whereNotBetween', () => {
		expect(keysOf(users().whereBetween('age', [26, 40]))).toEqual(['x', 'z']);
		expect(keysOf(users().whereNotBetween('age', [26, 40]))).toEqual(['y']);
	});

	it('whereInstanceOf', () => {
		class Animal {}
		class Dog extends Animal {}
		const result = collect<unknown>({ a: new Dog(), b: { plain: true }, c: new Animal() }).whereInstanceOf(Animal);
		expect(result.isAssociative).toBe(true);
		expect(keysOf(result)).toEqual(['a', 'c']);
	});
});

describe('where filters re-index lists', () => {
	it('where, whereIn, whereNotBetween and whereInstanceOf', () => {
		expect(keysOf(list().where('role', 'user'))).toEqual(['0', '1']);
		expect(keysOf(list().whereIn('id', [2, 3]))).toEqual(['0', '1']);
		expect(keysOf(list().whereInStrict('id', [3]))).toEqual(['0']);
		expect(list().whereNotBetween('age', [26, 40]).all()).toEqual([{ id: 2, name: 'Bob', role: 'user', age: 25 }]);
		class Box {}
		const box = new Box();
		expect(collect<unknown>([1, box]).whereInstanceOf(Box).all()).toEqual([box]);
	});
});

describe('unique keeps the first key of each value', () => {
	it('unique by value', () => {
		const result = nums().unique();
		expect(result.all()).toEqual({ a: 3, b: 1, c: 2 });
		expect(keysOf(result)).toEqual(['a', 'b', 'c']);
	});

	it('unique by key', () => {
		expect(keysOf(users().unique('role'))).toEqual(['x', 'y']);
	});

	it('unique by callback receives the string key', () => {
		expect(keysOf(nums().unique((_v, key) => key === 'd'))).toEqual(['a', 'd']);
	});

	it('uniqueStrict', () => {
		expect(collect<unknown>({ a: 1, b: '1', c: 1 }).uniqueStrict().all()).toEqual({ a: 1, b: '1' });
		expect(keysOf(users().uniqueStrict('role'))).toEqual(['x', 'y']);
	});

	it('unique re-indexes a list', () => {
		expect(keysOf(collect([3, 1, 2, 1]).unique())).toEqual(['0', '1', '2']);
	});
});

describe('diff and intersect keep keys', () => {
	it('diff', () => {
		expect(nums().diff([1, 9]).all()).toEqual({ a: 3, c: 2 });
		expect(collect([3, 1, 2, 1]).diff([1]).all()).toEqual([3, 2]);
	});

	it('intersect', () => {
		expect(nums().intersect([1, 2]).all()).toEqual({ b: 1, c: 2, d: 1 });
		expect(collect([3, 1, 2, 1]).intersect([1]).all()).toEqual([1, 1]);
	});

	it('diffUsing and intersectUsing', () => {
		const cmp = (a: number, b: number) => a - b;
		expect(nums().diffUsing([1], cmp).all()).toEqual({ a: 3, c: 2 });
		expect(nums().intersectUsing([1], cmp).all()).toEqual({ b: 1, d: 1 });
	});
});

describe('except and only', () => {
	it('keep keys on an associative collection', () => {
		expect(nums().except(['a', 'c']).all()).toEqual({ b: 1, d: 1 });
		expect(nums().only(['a', 'c']).all()).toEqual({ a: 3, c: 2 });
	});

	it('accept numeric keys on a list and re-index', () => {
		expect(collect([3, 1, 2, 1]).except(['a', 0]).all()).toEqual([1, 2, 1]);
		expect(collect([3, 1, 2, 1]).only(['a', 0, 1]).all()).toEqual([3, 1]);
		expect(collect([3, 1, 2, 1]).only([3, 1]).all()).toEqual([1, 1]);
	});

	it('accept a collection of keys', () => {
		expect(
			nums()
				.except(collect<string | number>(['a', 'b']))
				.all(),
		).toEqual({ c: 2, d: 1 });
		expect(
			nums()
				.only(collect<string | number>(['d']))
				.all(),
		).toEqual({ d: 1 });
	});

	it('null keeps everything', () => {
		expect(nums().except(null).all()).toEqual({ a: 3, b: 1, c: 2, d: 1 });
		expect(collect([1, 2]).only(null).all()).toEqual([1, 2]);
	});
});

describe('partition keeps keys on both sides', () => {
	it('with a callback', () => {
		const [pass, fail] = nums().partition((v) => v === 1);
		expect(pass.all()).toEqual({ b: 1, d: 1 });
		expect(fail.all()).toEqual({ a: 3, c: 2 });
		expect(pass.isAssociative).toBe(true);
	});

	it('with a key and an operator', () => {
		const [pass, fail] = users().partition('age', '>', 26);
		expect(keysOf(pass)).toEqual(['x', 'z']);
		expect(keysOf(fail)).toEqual(['y']);
	});

	it('re-indexes a list', () => {
		const [pass, fail] = collect([3, 1, 2, 1]).partition((v) => v === 1);
		expect(pass.all()).toEqual([1, 1]);
		expect(fail.all()).toEqual([3, 2]);
	});
});

describe('select keeps keys', () => {
	it('on an associative collection', () => {
		expect(users().select(['name', 'age']).all()).toEqual({
			x: { name: 'Ann', age: 30 },
			y: { name: 'Bob', age: 25 },
			z: { name: 'Cid', age: 35 },
		});
	});

	it('on a list', () => {
		expect(list().select(['name']).all()).toEqual([{ name: 'Ann' }, { name: 'Bob' }, { name: 'Cid' }]);
	});
});

describe('unique and duplicates compare loosely, their strict variants strictly', () => {
	it('unique drops loosely equal values, first occurrence wins', () => {
		expect(collect<unknown>([1, '1', 2, '2', 3]).unique().all()).toEqual([1, 2, 3]);
		expect(collect<unknown>(['1', 1, true]).unique().all()).toEqual(['1']);
		expect(collect<unknown>([null, undefined, 0, false, '']).unique().all()).toEqual([null, 0]);
	});

	it('unique keeps the first key on an associative collection', () => {
		const result = collect<unknown>({ a: 1, b: '1', c: 2, d: '2', e: 3 }).unique();
		expect(result.all()).toEqual({ a: 1, c: 2, e: 3 });
	});

	it('unique by key compares loosely', () => {
		const rows = collect({ p: { id: 1 }, q: { id: '1' as unknown }, r: { id: 2 } });
		expect(rows.unique('id').keys().all()).toEqual(['p', 'r']);
	});

	it('unique keeps distinct strings and every NaN', () => {
		expect(collect<unknown>(['1', '01', '1.0']).unique().all()).toEqual(['1', '01', '1.0']);
		expect(collect([Number.NaN, Number.NaN]).unique().count()).toBe(2);
	});

	it('uniqueStrict keeps values of different types', () => {
		expect(collect<unknown>([1, '1', 2, '2', 3]).uniqueStrict().all()).toEqual([1, '1', 2, '2', 3]);
	});

	it('duplicates finds loosely equal values, keyed by position', () => {
		expect(collect<unknown>([1, 2, '1']).duplicates().all()).toEqual({ 2: '1' });
		expect(collect<unknown>({ a: 1, b: true, c: 'x' }).duplicates().all()).toEqual({ b: true });
	});

	it('duplicatesStrict ignores values of different types', () => {
		expect(collect<unknown>([1, 2, '1']).duplicatesStrict().all()).toEqual({});
		expect(collect<unknown>([1, 2, 1]).duplicatesStrict().all()).toEqual({ 2: 1 });
	});

	it('loose unique matches a brute-force == scan for mixed primitives', () => {
		const pool: unknown[] = [
			0,
			1,
			-0,
			2,
			1.5,
			'',
			' ',
			'0',
			'1',
			'01',
			'1.0',
			'1.5',
			'a',
			true,
			false,
			null,
			undefined,
			Number.NaN,
			1n,
			Number.POSITIVE_INFINITY,
			'Infinity',
			'0x1',
			0n,
			' 1 ',
			Symbol.for('s'),
		];
		let seed = 7;
		const next = () => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return seed;
		};
		for (let run = 0; run < 500; run++) {
			const items = Array.from({ length: 1 + (next() % 12) }, () => pool[next() % pool.length]);
			const expected: unknown[] = [];
			for (const item of items) {
				// biome-ignore lint/suspicious/noDoubleEquals: reference implementation of loose equality
				if (!expected.some((seen) => seen == item)) expected.push(item);
			}
			expect(collect(items).unique().all()).toEqual(expected);
		}
	});
});
