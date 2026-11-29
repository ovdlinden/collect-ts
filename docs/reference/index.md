---
title: All methods
description: Every collection method, grouped by what it does, with how lists and keyed collections behave.
---

# All methods

A collection wraps an array or an object and gives you Laravel's methods for working with it. Methods that transform return a new collection, so calls chain. Methods such as `sum()` or `first()` return a value.

```ts
collect(['taylor', 'abigail', null])
  .map((name) => name?.toUpperCase())
  .reject((name) => !name)
  .all()
// → ['TAYLOR', 'ABIGAIL']
```

## Find a method

<!-- ct:replace <MethodIndex /> -->

The methods are grouped by what they do: [creating](/reference/creating), [finding](/reference/finding), [filtering](/reference/filtering), [transforming](/reference/transforming), [grouping](/reference/grouping), [aggregating](/reference/aggregating), [sorting](/reference/sorting), [combining](/reference/combining) and [checking](/reference/checking).

## Making a collection

`collect()` takes an array, an object, any iterable or a generator function.

```ts static
collect([1, 2, 3]);
collect({ name: 'Taylor' });
collect(new Set(['a', 'b']));
```

The `Collection` class has static helpers too: [`make`](/reference/creating#make), [`times`](/reference/transforming#times), [`range`](/reference/transforming#range), [`wrap`](/reference/creating#wrap) and [`fromJson`](/reference/creating#fromjson).

## Lists and keyed collections

A collection made from an array is a list. One made from an object is keyed. As with PHP arrays in Laravel, a keyed collection keeps its keys through filtering, slicing and set operations, and `groupBy`, `keyBy` and `countBy` return keyed collections. A list renumbers, so filtering a list gives you a list.

```ts
collect({ a: 1, b: 2, c: 3 }).filter((n) => n > 1).all()
// → { b: 2, c: 3 }
```

```ts
collect([1, 2, 3]).filter((n) => n > 1).all()
// → [2, 3]
```

Sorting (`sort`, `sortBy`, `reverse` and the others) always returns a list. JavaScript orders integer-like object keys by number, so a keyed result could not keep the sorted order.

## Higher-order messages

Some methods also work as properties that apply a property read or a method call to every item:

- `average`
- `avg`
- `contains`
- `doesntContain`
- `each`
- `every`
- `filter`
- `first`
- `flatMap`
- `groupBy`
- `keyBy`
- `last`
- `map`
- `max`
- `min`
- `partition`
- `reject`
- `skipUntil`
- `skipWhile`
- `some`
- `sortBy`
- `sortByDesc`
- `sum`
- `takeUntil`
- `takeWhile`
- `unique`

```ts
collect([
  { name: 'Alice', votes: 100 },
  { name: 'Bob', votes: 200 },
]).sum.votes
// → 300
```

## Lazy collections

For large or streaming sources, `collect.lazy()` and `.lazy()` give you a collection with the same methods that reads one item at a time.

<!-- ct:cta -->

[Read about lazy collections](/guide/lazy)
