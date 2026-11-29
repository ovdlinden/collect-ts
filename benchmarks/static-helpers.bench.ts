/**
 * Native vs Collection chaining
 *
 * This file used to compare the zero-allocation static helpers
 * (collect.where(), collect.pluck(), ...) with the fluent Collection API.
 * Those helpers were removed with the modular core, so only the native
 * baseline and the fluent API remain.
 */

import { test } from 'vitest';
import { collect } from '../dist/index.js';
import { STABLE_BENCH } from './bench-options.ts';

const generate = (n: number) =>
	Array.from({ length: n }, (_, i) => ({
		id: i,
		value: Math.random() * 100,
		category: `cat-${i % 50}`,
		active: i % 3 !== 0,
	}));

const data10k = generate(10_000);
const data100k = generate(100_000);

test('where @ 10K', async ({ bench }) => {
	await bench.compare(
		bench('native: items.filter(x => x.active)', () => {
			data10k.filter((x) => x.active);
		}),
		bench('collect(items).where(key, value).all()', () => {
			collect(data10k).where('active', true).all();
		}),
		STABLE_BENCH,
	);
});

test('pluck @ 10K', async ({ bench }) => {
	await bench.compare(
		bench('native: items.map(x => x.value)', () => {
			data10k.map((x) => x.value);
		}),
		bench('collect(items).pluck(key).all()', () => {
			collect(data10k).pluck('value').all();
		}),
		STABLE_BENCH,
	);
});

test('sum @ 10K', async ({ bench }) => {
	await bench.compare(
		bench('native: items.reduce((a,x) => a + x.value, 0)', () => {
			data10k.reduce((a, x) => a + x.value, 0);
		}),
		bench('collect(items).sum("value")', () => {
			collect(data10k).sum('value');
		}),
		STABLE_BENCH,
	);
});

test('where @ 100K', async ({ bench }) => {
	await bench.compare(
		bench('native: items.filter(x => x.active)', () => {
			data100k.filter((x) => x.active);
		}),
		bench('collect(items).where(key, value).all()', () => {
			collect(data100k).where('active', true).all();
		}),
		STABLE_BENCH,
	);
});

test('groupBy @ 10K', async ({ bench }) => {
	await bench.compare(
		bench('native: items.reduce((acc, x) => ...)', () => {
			data10k.reduce(
				(acc, x) => {
					const key = x.category;
					(acc[key] ??= []).push(x);
					return acc;
				},
				{} as Record<string, typeof data10k>,
			);
		}),
		bench('collect(items).groupBy(key).all()', () => {
			collect(data10k).groupBy('category').all();
		}),
		STABLE_BENCH,
	);
});

test('unique @ 10K', async ({ bench }) => {
	await bench.compare(
		bench('native: [...new Set(items.map(x => x.category))]', () => {
			[...new Set(data10k.map((x) => x.category))];
		}),
		bench('collect(items).unique("category").all()', () => {
			collect(data10k).unique('category').all();
		}),
		STABLE_BENCH,
	);
});
