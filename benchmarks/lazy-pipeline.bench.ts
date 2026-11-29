/**
 * Benchmarks for lazy pipeline execution.
 *
 * Measures the performance of deferred operations vs eager execution.
 */
import { test } from 'vitest';
import { collect } from '../dist/index.js';
import { STABLE_BENCH } from './bench-options.ts';

const items = Array.from({ length: 100_000 }, (_, i) => ({
	id: i,
	status: i % 3 === 0 ? 'active' : 'inactive',
	type: ['A', 'B', 'C'][i % 3],
	value: Math.random() * 100,
}));

test('Pipeline vs Native (100K items)', async ({ bench }) => {
	await bench.compare(
		bench('native: filter', () => {
			items.filter((x) => x.status === 'active');
		}),
		bench('Collection: where().all()', () => {
			collect(items).where('status', 'active').all();
		}),
		bench('native: filter + map', () => {
			items.filter((x) => x.status === 'active').map((x) => x.id);
		}),
		bench('Collection: where().pluck().all()', () => {
			collect(items).where('status', 'active').pluck('id').all();
		}),
		bench('native: filter + filter', () => {
			items.filter((x) => x.status === 'active').filter((x) => x.type === 'A');
		}),
		bench('Collection: where().where().all()', () => {
			collect(items).where('status', 'active').where('type', 'A').all();
		}),
		STABLE_BENCH,
	);
});

test('Chained operations (100K items)', async ({ bench }) => {
	await bench.compare(
		bench('native: filter + slice + sort', () => {
			const filtered = items.filter((x) => x.status === 'active');
			const sliced = filtered.slice(0, 100);
			[...sliced].sort((a, b) => a.value - b.value);
		}),
		bench('Collection: where().take().sortBy().all()', () => {
			collect(items).where('status', 'active').take(100).sortBy('value').all();
		}),
		bench('native: filter + skip + filter', () => {
			items
				.filter((x) => x.status === 'active')
				.slice(10)
				.filter((x) => x.type === 'B');
		}),
		bench('Collection: where().skip().where().all()', () => {
			collect(items).where('status', 'active').skip(10).where('type', 'B').all();
		}),
		STABLE_BENCH,
	);
});

test('whereIn optimization', async ({ bench }) => {
	const lookupValues = ['active', 'pending', 'processing'];
	await bench.compare(
		bench('native: filter + includes', () => {
			items.filter((x) => lookupValues.includes(x.status));
		}),
		bench('native: filter + Set.has', () => {
			const set = new Set(lookupValues);
			items.filter((x) => set.has(x.status));
		}),
		bench('Collection: whereIn() strict', () => {
			collect(items).whereIn('status', lookupValues, true).all();
		}),
		bench('Collection: whereIn() loose', () => {
			collect(items).whereIn('status', lookupValues).all();
		}),
		STABLE_BENCH,
	);
});

test('Terminal methods', async ({ bench }) => {
	await bench.compare(
		bench('native: filter + length', () => {
			items.filter((x) => x.status === 'active').length;
		}),
		bench('Collection: where().count()', () => {
			collect(items).where('status', 'active').count();
		}),
		bench('native: filter + reduce (sum)', () => {
			items.filter((x) => x.status === 'active').reduce((acc, x) => acc + x.value, 0);
		}),
		bench('Collection: where().sum()', () => {
			collect(items).where('status', 'active').sum('value');
		}),
		bench('native: filter[0]', () => {
			items.filter((x) => x.status === 'active')[0];
		}),
		bench('Collection: where().first()', () => {
			collect(items).where('status', 'active').first();
		}),
		STABLE_BENCH,
	);
});
