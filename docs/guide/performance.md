---
title: Performance
description: How fast collect-ts is next to plain arrays, where it wins, where it doesn't, and how the numbers are measured.
---

# Performance

collect-ts runs about as fast as plain array methods for most work, and faster for plucking, deduplicating, grouping large collections and long chains. Where it is slower, this page says so.

## Most methods match plain arrays

Summing, averaging and filtering run at the speed of the array method you would write by hand. Wrapping your data in a collection costs nothing you can measure at these sizes.

## Chains and keys are where it gains

A chain of array methods builds a new array at every step. A collection chain with keys instead of callbacks does less work per item, and the gap grows with the collection.

<!-- ct:compare -->

```ts [Native]
items
  .filter((item) => item.active)
  .map((item) => item.value)
  .reduce((sum, value) => sum + value, 0);
```

```ts [collect-ts]
collect(items)
  .where('active', true)
  .pluck('value')
  .sum();
```

At 100,000 items the collection version runs more than twice as often.

## The measurements

Runs per second for the same operation on plain arrays and on a collection. Pick a size to see how the gap changes as collections grow.

<!-- ct:bench size=100K -->

| Operation, 100K items | Native | collect-ts |
| --- | --- | --- |
| `pluck` | 1.1K/s | 2.5K/s |
| `unique` | 664/s | 1.3K/s |
| `groupBy` | 755/s | 1.1K/s |
| `filter → map → reduce` | 592/s | 1.4K/s |

On small collections the difference is small either way. At 10K items `groupBy` is slower than a hand-written `reduce`; from 100K items on, it is faster.

## Lazy stops early

A lazy collection only reads the items the result needs. Taking a few items from a large source is where that shows.

<!-- ct:replace <LazyReadout /> -->

Taking 10 items from 1,000,000 runs thousands of times as often lazily as eagerly.

The gain comes from not building the full array, not from generators being fast. A hand-written `for` loop that breaks early is faster still. Lazy collections match hand-written generators for chained steps, with the collection methods on top.

## Which to reach for

| When you | Use | Because |
| --- | --- | --- |
| Sum or average a field | Either | They run at the same speed |
| Pluck, deduplicate or group a large collection | `collect(items)` | It measured faster from 100K items, see above |
| Need the first few items of a large source | `.lazy()` | It stops after the items it needs |
| Chain several steps on a large collection | `collect(items)` or `.lazy()` | Fewer arrays are built along the way |
| Filter or map once | A plain array method | There is nothing to chain |
| Write a hot inner loop | A `for` loop | No abstraction at all |

## How it is measured

The benchmarks use [Vitest bench](https://vitest.dev/guide/features.html#benchmarking), which runs each operation many times and reports runs per second. They run on Node on an Apple M-series Mac. Your numbers will differ by machine and Node version.

Run them yourself:

```bash
bun run bench
bun run bench benchmarks/collect-vs-native.bench.ts
bun run bench benchmarks/lazy.bench.ts
```

`bun run bench:docs` writes the results this page draws from.

<!-- ct:cta -->

[Read about lazy collections](/guide/lazy)
