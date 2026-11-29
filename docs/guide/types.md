---
title: Types
description: How collect-ts infers types from your data, catches wrong keys at compile time and narrows unions.
---

# Types

collect-ts reads the types from your data and carries them through every call, so you write no annotations. Every type on this page comes from the TypeScript compiler, run on each sample when the site builds.

## A typo in a key is a compile error

In plain JavaScript, `users.map(u => u.emial)` returns a list of `undefined` and nobody notices until a field shows up blank. With a typed source, `pluck` only accepts keys that exist on the item.

```ts types
declare function fetchUsers(): Promise<User[]>
// ---cut---
interface User {
  id: number
  name: string
  email: string
  age: number
}

const users = await fetchUsers()

collect(users).pluck('emial') // [!code error]
```

The error under the line is the one your editor shows. Rename a property in the interface and every `pluck` that uses the old name stops compiling.

`pluck` and `value` check their keys today. Other methods that take a key, such as `where`, `sortBy`, `groupBy` and `sum`, accept any string. When you want the compiler to check the field there, pass a callback: `sortBy(u => u.name)`.

## Types follow the chain

The compiler tracks the item type through each step. You start with users and end with strings, without writing a type.

```ts types
declare const users: { name: string; email: string; age: number }[]
// ---cut---
const emails = collect(users)
  .filter(u => u.age >= 18)
  .pluck('email')
//  ^?
  .unique()
  .all()
//  ^?
```

After `pluck`, the items are strings, so the editor no longer offers user fields. `all()` returns a plain array, not a collection.

Dot paths into nested objects work the same way, up to six levels deep. A typo anywhere in the path is a compile error.

```ts types
declare const orders: Order[]
// ---cut---
interface Order {
  customer: { address: { city: string } }
}

const cities = collect(orders).pluck('customer.address.city').all()
//    ^?
```

## Each method returns its exact type

Every code sample on this page is compiled when the site builds: hover over a name to see its type. A few common results, for a collection of `T`:

| Call | Type |
| --- | --- |
| `all()` | `T[]` |
| `first()` | `T \| undefined` |
| `sum()` | `number` |
| `avg()`, `max()` | `number \| null` |
| `isEmpty()` | `boolean` |
| `keyBy('id')` | a keyed collection of `T` |
| `keyBy('id').all()` | `Record<string, T>` |

`first()` includes `undefined` because an empty collection has no first item. The compiler makes you handle that case.

## Type guards narrow a union

A collection of mixed values keeps the union: `collect([1, 'two', 3])` is a collection of `number | string`. Filter it with a check the compiler understands and the result holds only the narrowed type.

```ts types
collect([1, 'two', 3])
  .filter((x) => typeof x === 'number')
  .all()
//  ^?
// → [1, 3]
```

Since TypeScript 5.5, the compiler infers the guard from a plain `x => typeof x === 'number'`. For checks it can't infer, write the guard yourself: `(x): x is number => ...`. `reject`, `first`, `last`, `sole`, `firstOrFail` and `partition` narrow the same way, and `partition` narrows both halves.

`filter()` without a callback removes `null`, `undefined`, `false`, `0` and `''` at runtime, but its type stays the same:

```ts types
const names = collect(['Ada', null, 'Grace']).filter().all()
//    ^?
```

Write the guard when you need the narrower type: `filter((x): x is string => x !== null)`.

## `as const` keeps literal values

Without `as const`, an array of strings is typed `string[]`. With it, the collection keeps the exact values as a union.

```ts types
const statuses = collect(['pending', 'active', 'done'] as const)

const first = statuses.first()
//    ^?
```

`first` is the union of the three statuses, or `undefined`, instead of `string | undefined`. Use it when the values form a fixed set, such as statuses or roles.

## Type your source data

Inference starts from your data. If `fetchUsers()` returns `any`, every call after it is `any` too, and no key is checked. Give your source an interface and let the compiler do the rest.

Leave the results unannotated. The compiler already knows them, and an annotation can only hide a mistake.

## Generic functions keep the type

A reusable function passes its type parameter through the chain.

```ts types
function compact<T>(items: T[]): Collection<T> {
  return collect(items).filter(Boolean)
}

function emails<T extends { email: string }>(items: T[]): string[] {
  return collect(items).map(item => item.email).all()
}
```

The constraint on `emails` lets the callback read `item.email`. Use `map` here: `pluck('email')` needs a concrete item type to list its keys, and it does not accept a key on an open type parameter like `T`.

<!-- ct:cta -->
Next, process large or endless data with [lazy collections](/guide/lazy).
