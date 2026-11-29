import { describe, expect, it } from 'vitest';
import {
	arrayContains,
	arrayFilterByKey,
	arrayFilterBySet,
	arrayFindByKey,
	arrayGroupByKey,
	arrayMapByKey,
	sortItemsBy,
	sortItemsByKeys,
} from '../src/core/arrayUtils.ts';

describe('arrayFilterByKey', () => {
	const items = [
		{ id: 1, active: true, score: 10 },
		{ id: 2, active: false, score: 20 },
		{ id: 3, active: true, score: 30 },
		{ id: 4, active: false, score: 10 },
	];

	it('filters with loose equality (default)', () => {
		expect(arrayFilterByKey(items, 'score', '10')).toEqual([items[0], items[3]]);
		expect(arrayFilterByKey(items, 'score', 10)).toEqual([items[0], items[3]]);
	});

	it('filters with strict equality (===)', () => {
		expect(arrayFilterByKey(items, 'score', '10', '===')).toEqual([]);
		expect(arrayFilterByKey(items, 'score', 10, '===')).toEqual([items[0], items[3]]);
	});

	it('filters with != operator', () => {
		expect(arrayFilterByKey(items, 'active', true, '!=')).toEqual([items[1], items[3]]);
	});

	it('filters with <> operator (alias for !=)', () => {
		expect(arrayFilterByKey(items, 'active', true, '<>')).toEqual([items[1], items[3]]);
	});

	it('filters with > operator', () => {
		expect(arrayFilterByKey(items, 'score', 15, '>')).toEqual([items[1], items[2]]);
	});

	it('filters with < operator', () => {
		expect(arrayFilterByKey(items, 'score', 15, '<')).toEqual([items[0], items[3]]);
	});

	it('filters with >= operator', () => {
		expect(arrayFilterByKey(items, 'score', 20, '>=')).toEqual([items[1], items[2]]);
	});

	it('filters with <= operator', () => {
		expect(arrayFilterByKey(items, 'score', 20, '<=')).toEqual([items[0], items[1], items[3]]);
	});

	it('handles empty array', () => {
		expect(arrayFilterByKey([], 'id', 1)).toEqual([]);
	});

	it('handles no matches', () => {
		expect(arrayFilterByKey(items, 'id', 999)).toEqual([]);
	});

	it('handles single element array', () => {
		expect(arrayFilterByKey([items[0]], 'id', 1)).toEqual([items[0]]);
		expect(arrayFilterByKey([items[0]], 'id', 2)).toEqual([]);
	});
});

describe('arrayFilterBySet', () => {
	const items = [1, 2, 3, 4, 5];

	it('includes items in set', () => {
		const set = new Set([2, 4]);
		expect(arrayFilterBySet(items, set, true)).toEqual([2, 4]);
	});

	it('excludes items in set', () => {
		const set = new Set([2, 4]);
		expect(arrayFilterBySet(items, set, false)).toEqual([1, 3, 5]);
	});

	it('handles empty array', () => {
		expect(arrayFilterBySet([], new Set([1, 2]), true)).toEqual([]);
	});

	it('handles empty set', () => {
		expect(arrayFilterBySet(items, new Set(), true)).toEqual([]);
		expect(arrayFilterBySet(items, new Set(), false)).toEqual(items);
	});

	it('handles single element', () => {
		expect(arrayFilterBySet([3], new Set([3]), true)).toEqual([3]);
		expect(arrayFilterBySet([3], new Set([3]), false)).toEqual([]);
	});
});

describe('arrayMapByKey', () => {
	const items = [
		{ id: 1, name: 'Alice' },
		{ id: 2, name: 'Bob' },
		{ id: 3, name: 'Charlie' },
	];

	it('maps (plucks) values by key', () => {
		expect(arrayMapByKey(items, 'id')).toEqual([1, 2, 3]);
		expect(arrayMapByKey(items, 'name')).toEqual(['Alice', 'Bob', 'Charlie']);
	});

	it('handles empty array', () => {
		expect(arrayMapByKey([], 'id')).toEqual([]);
	});

	it('handles single element', () => {
		expect(arrayMapByKey([items[0]], 'name')).toEqual(['Alice']);
	});

	it('handles undefined values', () => {
		const itemsWithUndefined = [
			{ id: 1, name: undefined },
			{ id: 2, name: 'Bob' },
		];
		expect(arrayMapByKey(itemsWithUndefined, 'name')).toEqual([undefined, 'Bob']);
	});
});

describe('arrayFindByKey', () => {
	const items = [
		{ id: 1, active: true, score: 10 },
		{ id: 2, active: false, score: 20 },
		{ id: 3, active: true, score: 30 },
	];

	it('finds with loose equality (default)', () => {
		expect(arrayFindByKey(items, 'id', '2')).toBe(items[1]);
		expect(arrayFindByKey(items, 'id', 2)).toBe(items[1]);
	});

	it('finds with strict equality (===)', () => {
		expect(arrayFindByKey(items, 'id', '2', '===')).toBeUndefined();
		expect(arrayFindByKey(items, 'id', 2, '===')).toBe(items[1]);
	});

	it('finds with > operator', () => {
		expect(arrayFindByKey(items, 'score', 15, '>')).toBe(items[1]);
	});

	it('finds with < operator', () => {
		expect(arrayFindByKey(items, 'score', 15, '<')).toBe(items[0]);
	});

	it('finds with >= operator', () => {
		expect(arrayFindByKey(items, 'score', 20, '>=')).toBe(items[1]);
	});

	it('finds with <= operator', () => {
		expect(arrayFindByKey(items, 'score', 10, '<=')).toBe(items[0]);
	});

	it('finds with != operator', () => {
		expect(arrayFindByKey(items, 'active', true, '!=')).toBe(items[1]);
	});

	it('returns undefined for empty array', () => {
		expect(arrayFindByKey([], 'id', 1)).toBeUndefined();
	});

	it('returns undefined when not found', () => {
		expect(arrayFindByKey(items, 'id', 999)).toBeUndefined();
	});

	it('returns first match when multiple exist', () => {
		expect(arrayFindByKey(items, 'active', true)).toBe(items[0]);
	});
});

describe('arrayContains', () => {
	it('finds primitive values with loose equality', () => {
		expect(arrayContains([1, 2, 3], 2)).toBe(true);
		expect(arrayContains([1, 2, 3], '2')).toBe(true);
		expect(arrayContains([1, 2, 3], 4)).toBe(false);
	});

	it('handles empty array', () => {
		expect(arrayContains([], 1)).toBe(false);
	});

	it('handles null and undefined', () => {
		expect(arrayContains([null, 1, 2], null)).toBe(true);
		expect(arrayContains([undefined, 1, 2], undefined)).toBe(true);
		expect(arrayContains([null], undefined)).toBe(true);
	});

	it('handles single element array', () => {
		expect(arrayContains([5], 5)).toBe(true);
		expect(arrayContains([5], 6)).toBe(false);
	});

	it('handles boolean values', () => {
		expect(arrayContains([true, false], true)).toBe(true);
		expect(arrayContains([true, false], 1)).toBe(true);
		expect(arrayContains([true, false], 0)).toBe(true);
	});
});

describe('arrayGroupByKey', () => {
	const items = [
		{ id: 1, category: 'a' },
		{ id: 2, category: 'b' },
		{ id: 3, category: 'a' },
	];

	it('groups by string key', () => {
		const result = arrayGroupByKey(items, 'category');
		expect(result.get('a')).toEqual([items[0], items[2]]);
		expect(result.get('b')).toEqual([items[1]]);
	});

	it('handles boolean keys (converts to "1"/"0")', () => {
		const boolItems = [
			{ id: 1, active: true },
			{ id: 2, active: false },
			{ id: 3, active: true },
		];
		const result = arrayGroupByKey(boolItems, 'active');
		expect(result.get('1')?.length).toBe(2);
		expect(result.get('0')?.length).toBe(1);
	});

	it('handles null/undefined keys (converts to "")', () => {
		const nullItems = [
			{ id: 1, category: null as string | null },
			{ id: 2, category: undefined as string | undefined },
			{ id: 3, category: 'a' },
		];
		const result = arrayGroupByKey(nullItems, 'category');
		expect(result.get('')?.length).toBe(2);
		expect(result.get('a')?.length).toBe(1);
	});

	it('handles numeric keys (converts to string)', () => {
		const numItems = [
			{ id: 1, score: 10 },
			{ id: 2, score: 20 },
			{ id: 3, score: 10 },
		];
		const result = arrayGroupByKey(numItems, 'score');
		expect(result.get('10')?.length).toBe(2);
		expect(result.get('20')?.length).toBe(1);
	});

	it('returns empty map for empty array', () => {
		const result = arrayGroupByKey([], 'id' as never);
		expect(result.size).toBe(0);
	});
});

describe('sortItemsByKeys', () => {
	/** What sortBy did before: a stable comparator sort on the keys. */
	const reference = <T>(items: T[], keys: unknown[], descending: boolean): T[] => {
		const order = descending ? -1 : 1;
		return items
			.map((item, i) => ({ item, key: keys[i] as number }))
			.sort((a, b) => (a.key < b.key ? -order : a.key > b.key ? order : 0))
			.map((entry) => entry.item);
	};

	const check = (keys: unknown[]) => {
		const items = keys.map((_, i) => i);
		for (const descending of [false, true]) {
			expect(sortItemsByKeys(items, keys, descending)).toEqual(reference(items, keys, descending));
		}
	};

	it('sorts small-range integers stably (counting sort)', () => {
		check(Array.from({ length: 500 }, (_, i) => (i * 7) % 13));
		check(Array.from({ length: 50 }, (_, i) => -(i % 5)));
	});

	it('sorts floats, negatives, infinities and signed zeros stably (radix sort)', () => {
		const pool = [0, -0, 1.5, -1.5, 1e300, -1e300, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 5e-324, 2 ** 40];
		check(Array.from({ length: 1000 }, (_, i) => pool[(i * 31) % pool.length] * ((i % 3) + 1)));
		check(Array.from({ length: 1000 }, (_, i) => Math.sin(i) * 1e6));
	});

	it('keeps -0 and 0 equal, in input order', () => {
		const keys = Array.from({ length: 400 }, (_, i) => (i % 2 ? 0 : -0));
		const items = keys.map((_, i) => i);
		expect(sortItemsByKeys(items, keys, false)).toEqual(items);
		expect(sortItemsByKeys(items, keys, true)).toEqual(items);
	});

	it('falls back to the comparator for NaN, strings and mixed keys', () => {
		check(Array.from({ length: 300 }, (_, i) => (i % 7 === 0 ? Number.NaN : i % 10)));
		check(Array.from({ length: 300 }, (_, i) => `k${i % 17}`));
		check(Array.from({ length: 300 }, (_, i) => [3, '2', null, undefined, true][i % 5]));
	});
});

describe('sortItemsBy', () => {
	it('moves undefined items last without reading a key from them', () => {
		const seen: unknown[] = [];
		const result = sortItemsBy(
			[3, undefined, 1, 2],
			(item) => {
				seen.push(item);
				return item;
			},
			false,
		);
		expect(result).toEqual([1, 2, 3, undefined]);
		expect(seen).toEqual([3, 1, 2]);
	});
});
