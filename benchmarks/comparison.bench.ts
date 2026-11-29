import { test } from 'vitest';
import { Collection } from '../dist/index.js';
import { STABLE_BENCH } from './bench-options.ts';

const items = Array.from({ length: 10_000 }, (_, i) => ({ id: i, name: `user-${i}`, value: Math.random() }));

test('map 10K items', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items.map((x) => x.value * 2);
		}),
		bench('Collection', () => {
			new Collection(items).map((x) => x.value * 2).all();
		}),
		STABLE_BENCH,
	);
});

test('filter 10K items', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items.filter((x) => x.value > 0.5);
		}),
		bench('Collection', () => {
			new Collection(items).filter((x) => x.value > 0.5).all();
		}),
		STABLE_BENCH,
	);
});

test('filter + map + take(100)', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items
				.filter((x) => x.value > 0.3)
				.map((x) => x.value * 2)
				.slice(0, 100);
		}),
		bench('Collection', () => {
			new Collection(items)
				.filter((x) => x.value > 0.3)
				.map((x) => x.value * 2)
				.take(100)
				.all();
		}),
		STABLE_BENCH,
	);
});

test('find first matching', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items.find((x) => x.id === 500);
		}),
		bench('Collection', () => {
			new Collection(items).first((x) => x.id === 500);
		}),
		STABLE_BENCH,
	);
});

test('reduce (sum)', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items.reduce((acc, x) => acc + x.value, 0);
		}),
		bench('Collection', () => {
			new Collection(items).sum('value');
		}),
		STABLE_BENCH,
	);
});

test('pluck values', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			items.map((x) => x.name);
		}),
		bench('Collection', () => {
			new Collection(items).pluck('name').all();
		}),
		STABLE_BENCH,
	);
});

test('groupBy key', async ({ bench }) => {
	const grouped = items.map((x, i) => ({ ...x, category: i % 10 }));
	await bench.compare(
		bench('Native JS', () => {
			const result: Record<number, typeof grouped> = {};
			for (const item of grouped) {
				// biome-ignore lint/suspicious/noAssignInExpressions: idiomatic groupBy
				(result[item.category] ??= []).push(item);
			}
			return result;
		}),
		bench('Collection', () => {
			new Collection(grouped).groupBy('category');
		}),
		STABLE_BENCH,
	);
});

test('unique by key', async ({ bench }) => {
	const dupes = items.map((x, i) => ({ ...x, category: i % 100 }));
	await bench.compare(
		bench('Native JS', () => {
			const seen = new Set();
			return dupes.filter((x) => {
				if (seen.has(x.category)) return false;
				seen.add(x.category);
				return true;
			});
		}),
		bench('Collection', () => {
			new Collection(dupes).unique('category').all();
		}),
		STABLE_BENCH,
	);
});

test('sort by key', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			[...items].sort((a, b) => a.value - b.value);
		}),
		bench('Collection', () => {
			new Collection(items).sortBy('value').all();
		}),
		STABLE_BENCH,
	);
});

test('chained: where + pluck + unique + sort', async ({ bench }) => {
	await bench.compare(
		bench('Native JS', () => {
			const filtered = items.filter((x) => x.value > 0.5);
			const names = filtered.map((x) => x.name);
			const unique = [...new Set(names)];
			unique.sort();
			return unique;
		}),
		bench('Collection', () => {
			new Collection(items).where('value', '>', 0.5).pluck('name').unique().sort().all();
		}),
		STABLE_BENCH,
	);
});
