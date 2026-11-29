---
layout: home
title: collect-ts
description: Laravel's collections, typed for TypeScript. The same methods, with keys, paths and item types that follow every step.
---

<!-- ct:hero -->

# Laravel's collections, typed for TypeScript.

Chain the methods you know from Laravel. Keys, paths and item types follow every step, so your editor knows what `pluck('email')` returns before you run it.

1. **The same methods.** The names, arguments and results you know from Laravel's collections, kept in step with each Laravel release.
2. **Typed all the way.** Paths like `'address.city'` are checked against your items, and every step knows the type it returns.
3. **Only what you call.** The bundler plugin ships the methods your code uses and leaves out the rest.

```ts
interface User {
  name: string
  email: string
  active: boolean
  address: { city: string }
}
declare const users: User[]
// ---cut---
collect(users)
  .where('active', true)
  .pluck('email')
  .first()
```

<!-- ct:label From arrays -->

## Say what you want, not how to loop

A chain of array methods describes the loop. A collection describes the result: the active users' unique emails.

<!-- ct:compare -->

```ts [Native]
const emails = users
  .filter((user) => user.active)
  .map((user) => user.email)
  .reduce((seen, email) => {
    if (!seen.includes(email)) seen.push(email);
    return seen;
  }, [] as string[]);
```

```ts [collect-ts]
const emails = collect(users)
  .where('active', true)
  .pluck('email')
  .unique()
  .all();
```

<!-- ct:label Keys -->

## Keys survive every step

Group, filter and map a keyed collection and the keys stay where they were, the way they do in Laravel. Click the example to change it.

```ts
const orders = [
  { customer: 'Ada', country: 'NL', total: 120 },
  { customer: 'Grace', country: 'BE', total: 80 },
  { customer: 'Alan', country: 'NL', total: 45 },
];

collect(orders)
  .groupBy('country')
  .map((group) => group.sum('total'))
  .all()
// → { NL: 165, BE: 80 }
```

<!-- ct:label Lazy -->

## Stop when you have enough

A lazy collection runs the chain one item at a time and stops as soon as the result is complete. Taking ten items from a million reads only as many as it needs.

<!-- ct:replace <LazyReadout /> -->

The eager chain filters all 1,000,000 users before it takes ten. The lazy chain reads users until ten have passed every step. In the benchmarks, that runs thousands of times as often.

[Performance](/guide/performance) has every measurement, including the ones where plain arrays win.

<!-- ct:label Bundle size -->

## Pay for the methods you call

Import `collect` and you get every method. Add the bundler plugin and your build keeps only the ones your code calls.

<!-- ct:replace <BundleStats /> -->

With the plugin, a chain of four methods comes to about 3 KB gzipped. One method imported on its own is a fraction of a kilobyte.

The [tree-shaking guide](/guide/tree-shaking) has the numbers and the setup for Vite, Rollup, webpack and esbuild.

<!-- ct:label Coming from -->

## Start from what you know

<!-- ct:cards -->

| Guide | What it covers |
| --- | --- |
| [Laravel](/coming-from/laravel) | What stays the same, and the few places JavaScript makes collect-ts differ from PHP. |
| [JavaScript](/coming-from/javascript) | Your array methods as collection methods, and when plain arrays are still the better tool. |
| [Lodash](/coming-from/lodash) | Lodash functions as one chain, with keys and types kept. |

<!-- ct:cta -->

[Read the quick start](/guide/quick-start)
