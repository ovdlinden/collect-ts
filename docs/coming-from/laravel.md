---
title: Coming from Laravel
description: What carries over from Laravel collections to collect-ts, and the places where JavaScript makes it behave differently.
---

# Coming from Laravel

collect-ts ports Laravel's `Collection` and `LazyCollection` to TypeScript, with the same method names, arguments and results. This page covers the syntax you translate and the few places where JavaScript changes the behavior.

## Your PHP chain translates line by line

Swap `->` for `.` and `fn ($user) =>` for `user =>`. Method names and arguments stay the same, and callbacks receive the value first and the key second, as in PHP.

<!-- ct:compare -->

```php [Laravel]
$emails = collect($users)
    ->where('active', true)
    ->sortBy('name')
    ->pluck('email');
```

```ts [collect-ts]
const emails = collect(users)
  .where('active', true)
  .sortBy('name')
  .pluck('email')
```

The `LARAVEL_COLLECTION_VERSION` export names the Laravel release the methods follow. Eloquent's collection methods, such as `load` and `modelKeys`, are not ported: the frontend has no models.

## Props from your controller are ready to use

Inertia props arrive as plain arrays and objects. Wrap them in `collect()` to search, sort and group in the component, with no request to the server.

```tsx
import { usePage } from '@inertiajs/react'
import { collect } from 'collect-ts'

export default function Products({ search }: { search: string }) {
  const { products } = usePage<{ products: Product[] }>().props
  const visible = collect(products)
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    .sortBy('price')
    .all()
  return <ul>{visible.map(p => <li key={p.id}>{p.name}</li>)}</ul>
}
```

## Lists re-index, keyed collections keep their keys

PHP has one array type. JavaScript has two, so an array gives you a list and an object gives you a keyed collection. Lists re-index after `filter`, `sortBy` and `unique`, so you never call `values()` to close the gaps.

```ts
collect([10, 20, 30, 40])
  .filter(n => n > 15)
  .all()
// → [20, 30, 40]
```

Keyed collections keep their keys, as in Laravel. Keys come back as strings, because JavaScript object keys are strings: `keyBy('id')` gives you `'7'`, where PHP gives you `7`.

```ts
collect({ draft: 3, published: 12, archived: 0 })
  .filter(n => n > 0)
  .all()
// → { draft: 3, published: 12 }
```

## Loose comparisons follow JavaScript

`where`, `contains`, `whereIn` and the other loose methods compare with JavaScript's `==`, not PHP's. In PHP, `0 == null` and `'' == null` are true. In JavaScript they are false, so the same `where` matches fewer items.

```ts
collect([{ id: 1, coupon: null }, { id: 2, coupon: '' }, { id: 3, coupon: 0 }])
  .where('coupon', null)
  .pluck('id')
  .all()
// → [1]
```

Laravel returns all three ids here. When you want `===`, use the strict variants: `whereStrict`, `containsStrict`, `whereInStrict`.

## Numeric strings are not numbers

Laravel sends some numbers as strings in JSON, for example attributes cast as `decimal:2`. PHP adds numeric strings; JavaScript does not. `sum`, `avg`, `min` and `max` skip strings, and `sortBy` compares them as text, so `'10'` sorts before `'9'`. Convert in a callback.

```ts
collect([{ id: 1, total: '19.99' }, { id: 2, total: '5.01' }])
  .sum(order => Number(order.total))
// → 25
```

On the same data, `sum('total')` returns `0`.

## Missing values are undefined

`first`, `last`, `get` and `pluck` give `undefined` where Laravel gives `null`. Aggregates on an empty collection, such as `avg`, `min`, `max` and `median`, return `null` as in Laravel. Use `??` for a fallback, or pass the default as you would in PHP.

```ts
collect([])
  .first(null, 'no orders')
// → 'no orders'
```

## In-place methods change the array you passed

PHP copies an array when you pass it, so `push` on a collection never touches the original. A collection made from a JavaScript array uses that array without copying it. `push`, `pop`, `shift`, `prepend`, `put`, `splice` and `transform` change your array too.

```ts
const tags = ['php', 'laravel']
collect(tags).push('typescript')
tags
// → ['php', 'laravel', 'typescript']
```

Pass a copy, `collect([...tags])`, when the array belongs to someone else, such as Inertia props. Methods that return a new collection, such as `filter`, `map` and `sortBy`, never change the original.

## A few PHP shapes change

Most methods translate as is. These are the ones where PHP syntax has no direct JavaScript form, or where collect-ts takes a narrower argument.

| Laravel | collect-ts |
| --- | --- |
| `mapWithKeys(fn ($u) => [$u->email => $u->name])` | `mapWithKeys(u => [u.email, u.name])` returns a pair |
| `sortBy([['role', 'asc'], ['age', 'desc']])` | Not supported: chain one sort per key, last key first |
| `$users->sum->votes` | `users.sum.votes` |
| `Collection::macro('name', fn)` | `Collection.macro('name', fn)` |
| `Collection::times(3)`, `Collection::range(1, 5)` | `Collection.times(3)`, `Collection.range(1, 5)` |
| `LazyCollection::make(fn)` | `collect.lazy(fn)` |
| `json_encode($collection)` | `collection.toJson()` or `JSON.stringify(collection.all())` |

`JSON.stringify` on a collection itself prints its internals, so call `all()` first. Sorts are stable, so chaining a sort per key gives you a multi-key sort. Sort by the last key first:

```ts
collect([
  { name: 'Taylor', role: 'admin', age: 30 },
  { name: 'Abigail', role: 'user', age: 25 },
  { name: 'James', role: 'user', age: 41 },
])
  .sortByDesc('age')
  .sortBy('role')
  .pluck('name')
  .all()
// → ['Taylor', 'James', 'Abigail']
```

## TypeScript checks the paths you pluck

`pluck` checks its path against your types, nested paths included. A typo fails to compile instead of returning `undefined` at runtime.

```ts types
declare const users: User[]
// ---cut---
interface User {
  name: string
  email: string
  address: { city: string }
}

collect(users).pluck('address.cty') // [!code error]
```

TypeScript rejects `'address.cty'` and lists the paths `User` has. `where`, `groupBy` and `sortBy` accept any string today, so a typo there still compiles. The [types guide](/guide/types) covers what is inferred.

## Lazy collections work as in Laravel

`collect.lazy()` takes an array, an iterable or a generator function, the same way `LazyCollection::make()` does. Calling `.lazy()` on a collection works too. Each step pulls only the items the next step needs.

```ts
collect.lazy(function* () {
  let id = 1
  while (true) yield { id: id++ }
})
  .filter(row => row.id % 2 === 0)
  .take(3)
  .pluck('id')
  .all()
// → [2, 4, 6]
```

For async sources such as paginated APIs, use `collect.async()`. The [lazy guide](/guide/lazy) has the details.

<!-- ct:cta -->

[Install collect-ts and write your first chain](/guide/quick-start)
