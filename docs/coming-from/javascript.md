---
title: Coming from JavaScript arrays
description: What a collection adds to the array methods you already use, how it differs from an array, and when a plain array is the better choice.
---

# Coming from JavaScript arrays

You already know `filter`, `map` and `reduce`. This page shows what a collection adds on top of them, where it behaves differently from an array, and when to stay with the array.

## A key replaces the one-line callback

Most callbacks in array code read one property. Collection methods take the key instead.

<!-- ct:compare -->

```ts [Native]
const emails = users.map(user => user.email)
const revenue = orders.reduce((sum, order) => sum + order.total, 0)
const admin = users.find(user => user.role === 'admin')
```

```ts [collect-ts]
const emails = collect(users).pluck('email')
const revenue = collect(orders).sum('total')
const admin = collect(users).firstWhere('role', 'admin')
```

Dots reach into nested objects. A missing step gives `undefined` instead of a `TypeError`.

```ts
collect([
  { id: 1, customer: { address: { city: 'Utrecht' } } },
  { id: 2, customer: null },
])
  .pluck('customer.address.city')
  .all()
// → ['Utrecht', undefined]
```

## Grouping and counting take one call

The jobs that need a `reduce` with an accumulator in plain JavaScript are single methods: `groupBy`, `countBy`, `keyBy`, `partition`, `chunk` and `unique` by key.

<!-- ct:compare -->

```ts [Native]
const countByStatus = orders.reduce((acc, order) => {
  acc[order.status] = (acc[order.status] ?? 0) + 1
  return acc
}, {} as Record<string, number>)
```

```ts [collect-ts]
const countByStatus = collect(orders).countBy('status')
```

```ts
collect([
  { id: 1, status: 'paid' },
  { id: 2, status: 'open' },
  { id: 3, status: 'paid' },
])
  .countBy('status')
  .all()
// → { paid: 2, open: 1 }
```

Modern runtimes ship `Object.groupBy`, which covers grouping by a callback. Reach for `groupBy` when you want to keep chaining on the groups.

## Call all() to get the array back

Methods that return many items return a new collection, so you can keep chaining. Call `all()` at the end for the array. Methods that return one value, such as `sum`, `count` and `first`, return it directly.

```ts
collect([1, 2, 3, 4, 5])
  .filter(n => n > 2)
  .map(n => n * 2)
  .all()
// → [6, 8, 10]
```

A collection is iterable, so spread, `for...of` and `Array.from` work on it. It has no `length`: use `count()`. `JSON.stringify` on a collection prints its internals, so pass it `all()`, or call `toJson()`.

## Sorting leaves the original alone

`Array.prototype.sort` and `reverse` change the array you call them on. `sort`, `sortBy` and `reverse` on a collection return a new one, and so do `filter`, `map` and the other chaining methods.

```ts
const prices = [30, 10, 20]
collect(prices).sort().all()
prices
// → [30, 10, 20]
```

A few methods change the collection in place, as in Laravel: `push`, `pop`, `shift`, `prepend`, `put`, `splice` and `transform`. A collection made from an array uses that array without copying it, so these methods change your array too. Pass a copy, `collect([...items])`, when the array belongs to someone else, such as component props.

## Callbacks get the key, not the array

Array callbacks receive the item, its index and the array. Collection callbacks receive the item and its key. On a collection made from an object, the key is the property name.

```ts
collect({ apples: 3, pears: 0, plums: 5 })
  .map((count, fruit) => `${count} ${fruit}`)
  .values()
  .all()
// → ['3 apples', '0 pears', '5 plums']
```

Objects get the same methods as arrays. `only`, `except` and `filter` keep the property names.

```ts
collect({ name: 'Taylor', email: 'taylor@example.com', password: 'secret' })
  .except(['password'])
  .all()
// → { name: 'Taylor', email: 'taylor@example.com' }
```

## Comparisons are loose by default

`contains`, `where` and `whereIn` compare with `==`, as Laravel does. `Array.prototype.includes` compares strictly, so the same check can give a different answer.

```ts
collect([1, 2, 3])
  .contains('2')
// → true
```

`[1, 2, 3].includes('2')` is `false`. Use `containsStrict`, `whereStrict` or `whereInStrict` when the type must match.

## A plain array is sometimes the better choice

A collection earns its place when you chain several steps or when a key replaces a callback. For a single `filter` or `map` there is nothing to chain, and a hot inner loop is fastest as a `for` loop. The [performance guide](/guide/performance) has the measurements.

For large or endless sources, `.lazy()` reads only the items the result needs. The [lazy guide](/guide/lazy) shows how.

<!-- ct:cta -->

[Install collect-ts and write your first chain](/guide/quick-start)
