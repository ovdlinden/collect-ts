---
outline: 2
---

# Collections

A collection wraps an array or an object and gives you Laravel's fluent methods for working with it. Methods that transform a collection return a new one, so calls chain; methods such as `sum()` or `first()` return a value.

```typescript
import { collect } from 'collect-ts'

collect(['taylor', 'abigail', null])
    .map(name => name?.toUpperCase())
    .reject(name => !name)
    .all()
// → ['TAYLOR', 'ABIGAIL']
```

## Creating collections

`collect()` accepts an array, an object, any iterable or a generator function:

```typescript
collect([1, 2, 3])                 // a list
collect({ name: 'Taylor' })        // a keyed collection
collect(new Set(['a', 'b']))       // any iterable
```

The `Collection` class has static helpers too: [`Collection.make`](./creating#make), [`times`](./transforming#times), [`range`](./transforming#range), [`wrap`](./creating#wrap) and [`fromJson`](./creating#fromjson).

## Lists and keyed collections

A collection is either a **list** (created from an array) or **keyed** (created from an object). Like PHP arrays in Laravel, keyed collections keep their keys through filtering, slicing and set operations, and methods such as `groupBy`, `keyBy` and `countBy` return keyed collections. Lists re-index, so `filter` on a list gives you a list again.

```typescript
collect({ a: 1, b: 2, c: 3 }).filter(n => n > 1).all()
// → { b: 2, c: 3 }

collect([1, 2, 3]).filter(n => n > 1).all()
// → [2, 3]
```

Sorting (`sort`, `sortBy`, `reverse`, …) always returns a list: JavaScript objects order integer-like keys numerically, so a keyed result could not keep the sorted order.

## Available methods

<MethodIndex />

Methods are grouped by what they do: [creating](./creating), [finding](./finding), [filtering](./filtering), [transforming](./transforming), [grouping](./grouping), [aggregating](./aggregating), [sorting](./sorting), [combining](./combining) and [checking](./checking). To add your own, see [extending collections](./extending).

## Higher-order messages

Several methods double as properties that apply a property access or method call to every item: `average`, `avg`, `contains`, `doesntContain`, `each`, `every`, `filter`, `first`, `flatMap`, `groupBy`, `keyBy`, `last`, `map`, `max`, `min`, `partition`, `reject`, `skipUntil`, `skipWhile`, `some`, `sortBy`, `sortByDesc`, `sum`, `takeUntil`, `takeWhile` and `unique`.

```typescript
collect([
    { name: 'Alice', votes: 100 },
    { name: 'Bob', votes: 200 },
]).sum.votes
// → 300

class User {
    constructor(public name: string) {}
    notify() { return `Notifying ${this.name}` }
}

collect([new User('Alice'), new User('Bob')]).map.notify().all()
// → ['Notifying Alice', 'Notifying Bob']
```

## Lazy collections

For large or streaming sources, `collect.lazy()` and `.lazy()` give you a generator-backed collection with the same methods. See [lazy evaluation](/03-lazy).
