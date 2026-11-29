/**
 * Positional methods on associative collections keep their keys, like Laravel;
 * on lists they re-index.
 */

import { describe, expect, it } from 'vitest';
import { collect } from '../../src/index.ts';

const assoc = () => collect({ a: 3, b: 1, c: 2, d: 1 });

describe('positional methods keep keys on associative collections', () => {
	it('take keeps the first keys', () => {
		const result = assoc().take(2);
		expect(result.all()).toEqual({ a: 3, b: 1 });
		expect(result.keys().all()).toEqual(['a', 'b']);
	});

	it('take with a negative limit keeps the last keys', () => {
		expect(assoc().take(-2).all()).toEqual({ c: 2, d: 1 });
	});

	it('take re-indexes a list', () => {
		expect(collect([3, 1, 2, 1]).take(-2).keys().all()).toEqual(['0', '1']);
	});

	it('skip keeps the remaining keys', () => {
		expect(assoc().skip(1).all()).toEqual({ b: 1, c: 2, d: 1 });
	});

	it('slice keeps keys with and without a length', () => {
		expect(assoc().slice(1).keys().all()).toEqual(['b', 'c', 'd']);
		expect(assoc().slice(1, 2).all()).toEqual({ b: 1, c: 2 });
		expect(assoc().slice(-1).all()).toEqual({ d: 1 });
	});

	it('forPage keeps the keys of the page', () => {
		expect(assoc().forPage(2, 2).all()).toEqual({ c: 2, d: 1 });
		expect(assoc().forPage(3, 2).all()).toEqual({});
	});

	it('forPage re-indexes a list', () => {
		expect(collect([1, 2, 3, 4, 5]).forPage(2, 2).all()).toEqual([3, 4]);
	});
});

describe('splice on associative collections', () => {
	it('removes by position and renumbers the rest', () => {
		const collection = assoc();
		const removed = collection.splice(1, 1);
		expect(removed.all()).toEqual([1]);
		expect(collection.all()).toEqual({ 0: 3, 1: 2, 2: 1 });
	});

	it('inserts replacement items', () => {
		const collection = collect<number | string>({ a: 3, b: 1, c: 2, d: 1 });
		const removed = collection.splice(1, 1, ['r']);
		expect(removed.all()).toEqual([1]);
		expect(collection.all()).toEqual({ 0: 3, 1: 'r', 2: 2, 3: 1 });
	});

	it('removes everything from the offset without a length', () => {
		const collection = assoc();
		expect(collection.splice(2).all()).toEqual([2, 1]);
		expect(collection.all()).toEqual({ 0: 3, 1: 1 });
	});
});

describe('chunk and splitIn', () => {
	it('chunk keeps keys inside each chunk of an associative collection', () => {
		const chunks = assoc().chunk(2);
		expect(chunks.map((chunk) => chunk.all()).all()).toEqual([
			{ a: 3, b: 1 },
			{ c: 2, d: 1 },
		]);
		expect(chunks.first()?.isAssociative).toBe(true);
	});

	it('chunk drops keys of an associative collection when asked', () => {
		const chunks = assoc().chunk(2, false);
		expect(chunks.map((chunk) => chunk.all()).all()).toEqual([
			[3, 1],
			[2, 1],
		]);
	});

	it('chunk re-indexes a list by default', () => {
		const chunks = collect([1, 2, 3, 4]).chunk(2);
		expect(chunks.last()?.keys().all()).toEqual(['0', '1']);
	});

	it('chunk keeps list keys when preserveKeys is true', () => {
		const chunks = collect([1, 2, 3, 4]).chunk(2, true);
		expect(chunks.last()?.all()).toEqual([3, 4]);
		expect(chunks.last()?.keys().all()).toEqual(['2', '3']);
	});

	it('splitIn keeps keys like chunk', () => {
		const groups = assoc().splitIn(3);
		expect(groups.map((group) => group.all()).all()).toEqual([
			{ a: 3, b: 1 },
			{ c: 2, d: 1 },
		]);
	});

	it('mapSpread receives keyed chunks', () => {
		const result = assoc()
			.chunk(2)
			.mapSpread((chunk, key) => [(chunk as ReturnType<typeof assoc>).keys().all(), key]);
		expect(result.all()).toEqual([
			[['a', 'b'], 0],
			[['c', 'd'], 1],
		]);
	});
});

describe('zip', () => {
	it('is as long as the longest input, padded with undefined', () => {
		const result = collect([3, 1, 2]).zip(['p', 'q']);
		expect(result.map((pair) => pair.all()).all()).toEqual([
			[3, 'p'],
			[1, 'q'],
			[2, undefined],
		]);
	});

	it('pads the collection side when it is shorter', () => {
		const result = collect<string>([]).zip(['p']);
		expect(result.map((pair) => pair.all()).all()).toEqual([[undefined, 'p']]);
	});

	it('zips the values of an associative collection with several arrays', () => {
		const result = assoc().zip(['p'], ['x', 'y']);
		expect(result.map((tuple) => tuple.all()).all()).toEqual([
			[3, 'p', 'x'],
			[1, undefined, 'y'],
			[2, undefined, undefined],
			[1, undefined, undefined],
		]);
	});
});
