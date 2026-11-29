# collect-ts

**Laravel Collections for TypeScript.** The same fluent API you use in Laravel, fully typed, tree-shakeable and kept in sync with Laravel 13.x.

[![CI](https://github.com/ovdlinden/collect-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/ovdlinden/collect-ts/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/collect-ts)](https://www.npmjs.com/package/collect-ts)
[![JSR](https://jsr.io/badges/@ovdlinden/collect-ts)](https://jsr.io/@ovdlinden/collect-ts)
[![codecov](https://codecov.io/gh/ovdlinden/collect-ts/graph/badge.svg)](https://codecov.io/gh/ovdlinden/collect-ts)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/ovdlinden/collect-ts/badge)](https://securityscorecards.dev/viewer/?uri=github.com/ovdlinden/collect-ts)
[![Laravel 13.x](https://img.shields.io/badge/Laravel-13.x-FF2D20)](https://laravel.com/docs/13.x/collections)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

```ts
import { collect } from 'collect-ts';

collect(orders)
  .where('status', 'paid')
  .groupBy('customer')
  .map((orders, customer) => ({ customer, total: orders.sum('total') }))
  .sortByDesc('total')
  .take(10)
  .all();
```

## Why

| What you're doing | Plain JavaScript | collect-ts |
| --- | --- | --- |
| Group by category | `items.reduce((acc, item) => { … }, {})` | `collect(items).groupBy('category')` |
| Unique emails | `[...new Set(users.map(u => u.email))]` | `collect(users).pluck('email').unique()` |
| Sum order totals | `orders.reduce((sum, o) => sum + o.total, 0)` | `collect(orders).sum('total')` |
| First active admin | `users.find(u => u.active && u.role === 'admin')` | `collect(users).where('active', true).firstWhere('role', 'admin')` |

- **Laravel's API, method for method.** 170+ methods, tracked against Laravel's own documentation so new upstream methods show up as failing checks.
- **TypeScript first.** Dot-notation paths, key-aware results (`groupBy` returns a keyed collection, `filter` with a type guard narrows), higher-order messaging (`collect(users).map.email`).
- **Pay for what you use.** One module per method. Build a collection with only the methods you call, or use the standalone functions.
- **Lazy and async.** Generator-backed `LazyCollection` and `AsyncLazyCollection` for large or streaming sources.
- **No dependencies.** ESM only.

## Install

```bash
bun add collect-ts
npm install collect-ts
pnpm add collect-ts
deno add jsr:@ovdlinden/collect-ts
```

Requires an ES2022 runtime: Node 22+, Bun, Deno or a current browser.

## Usage

```ts
import { collect } from 'collect-ts';

collect([1, 2, 3, 4, 5])
  .filter(n => n > 2)
  .map(n => n * 2)
  .sum();
// → 24

// Keyed collections keep their keys, like PHP arrays
collect(users).keyBy('id').get(42);

// Lazy: stream a huge source and stop early
collect.lazy(function* () {
  yield* readRows();
})
  .filter(row => row.active)
  .take(100)
  .all();
```

### With Inertia.js

The `where()`, `pluck()` and `sortBy()` from your controllers work the same in your components:

```tsx
import { usePage } from '@inertiajs/react';
import { collect } from 'collect-ts';

export default function ProductList() {
  const { products } = usePage().props;

  return (
    <ul>
      {collect(products)
        .where('in_stock', true)
        .sortBy('price')
        .map(p => <li key={p.id}>{p.name}</li>)
        .all()}
    </ul>
  );
}
```

## Bundle size

| Import | Size (min + brotli) |
| --- | --- |
| `collect` from `collect-ts`, every method | ~13 kB |
| `createCollection` with four methods | ~2.6 kB |
| One function from `collect-ts/fn` | under 100 B |

```ts
// Only the methods you pass are bundled
import { createCollection } from 'collect-ts/core';
import { filterMethod } from 'collect-ts/methods/filter';
import { mapMethod } from 'collect-ts/methods/map';

const collect = createCollection([filterMethod, mapMethod]);

// Or plain functions over arrays
import { groupBy } from 'collect-ts/fn';
groupBy(users, 'role');
```

A bundler plugin (`collect-ts/plugin`, for Vite, Rollup, webpack and esbuild) can rewrite ordinary `collect()` calls into `createCollection()` for you. See the [tree-shaking guide](https://collect-ts.dev/guide/tree-shaking).

## Documentation

[collect-ts.dev](https://collect-ts.dev): every method with examples, guides for [Laravel](https://collect-ts.dev/for/laravel-developers), [lodash](https://collect-ts.dev/for/lodash-users) and [JavaScript](https://collect-ts.dev/for/javascript-developers) developers, TypeScript patterns, lazy collections, benchmarks and an in-browser playground.

## Versioning

collect-ts follows semantic versioning on its own schedule. The Laravel version it implements is recorded as `laravelCollectionVersion` in `package.json`.

| collect-ts | Laravel Collections |
| --- | --- |
| 1.x | 13.x |
| 0.x | 12.x |

## License

MIT. Collections are Laravel's design, by [Taylor Otwell](https://github.com/taylorotwell) and the [Laravel](https://laravel.com) contributors.
