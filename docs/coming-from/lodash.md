---
title: Coming from lodash
description: How the lodash calls you use map to collect-ts methods, the differences that change results, and what to keep lodash for.
---

# Coming from lodash

lodash passes your data into a function. collect-ts wraps the data once and chains methods on it. This page maps lodash calls to collect-ts methods and lists the differences that change your results.

## Wrap once, then chain

There is no `_.chain()` and no `.value()`. A chain that returns many items ends with `all()`, and methods that return one value, such as `sum` or `first`, return it directly.

<!-- ct:compare -->

```ts [Lodash]
_.chain(users)
  .filter('active')
  .groupBy('role')
  .mapValues(group => _.map(group, 'name'))
  .value()
```

```ts [collect-ts]
collect(users)
  .where('active', true)
  .groupBy('role')
  .map(group => group.pluck('name').all())
  .all()
```

```ts
collect([
  { name: 'Taylor', role: 'admin', active: true },
  { name: 'Abigail', role: 'user', active: true },
  { name: 'James', role: 'user', active: false },
])
  .where('active', true)
  .groupBy('role')
  .map(group => group.pluck('name').all())
  .all()
// → { admin: ['Taylor'], user: ['Abigail'] }
```

## Most calls have a direct match

Method names follow Laravel, so some lodash names change. Rows marked with a section link behave differently enough to read that section first.

| lodash | collect-ts |
| --- | --- |
| `_.map(items, 'name')` | `pluck('name')` |
| `_.map`, `_.flatMap`, `_.filter`, `_.reject`, `_.reduce` | Same names, as methods |
| `_.filter(items, { active: true })` | `where('active', true)` |
| `_.find`, `_.findLast` | `first(fn)`, `last(fn)`, or `firstWhere('role', 'admin')` |
| `_.forEach` | `each`, which also stops when the callback returns `false` |
| `_.groupBy`, `_.keyBy`, `_.countBy`, `_.partition` | Same names ([groups are collections](#groups-are-collections)) |
| `_.sumBy`, `_.meanBy` | `sum('total')`, `avg('total')` |
| `_.minBy`, `_.maxBy` | `min`, `max` ([return the value](#min-and-max-return-the-value)) |
| `_.uniq`, `_.uniqBy(items, 'email')` | `unique()`, `unique('email')` |
| `_.difference`, `_.intersection` | `diff`, `intersect` |
| `_.union(a, b)` | `concat(b).unique()` ([union differs](#union-adds-missing-keys)) |
| `_.sortBy`, `_.orderBy` | `sortBy`, `sortByDesc` ([several keys](#sort-by-several-keys-with-a-chain)) |
| `_.flatten`, `_.flattenDeep` | `flatten(1)`, `flatten()` ([depth differs](#flatten-goes-all-the-way-down)) |
| `_.chunk`, `_.zip`, `_.shuffle` | Same names |
| `_.take`, `_.takeRight`, `_.drop` | `take(n)`, `take(-n)`, `skip(n)` |
| `_.slice(items, 1, 3)` | `slice(1, 2)` ([takes a length](#slice-takes-a-length)) |
| `_.head`, `_.last`, `_.nth(items, 2)` | `first()`, `last()`, `get(2)` ([not `nth`](#nth-takes-every-nth-item)) |
| `_.includes`, `_.some`, `_.every` | `contains`, `some`, `every` |
| `_.isEmpty`, `_.size` | `isEmpty()`, `count()` |
| `_.sample` | `random()` |
| `_.compact` | `filter()` with no callback |
| `_.join(items, ', ')` | `implode(', ')` or `join(', ')` |
| `_.pick`, `_.omit` | `only`, `except` |
| `_.keys`, `_.values` | `keys`, `values` |
| `_.mapValues(obj, fn)` | `map(fn)` on a collection made from an object |
| `_.mapKeys(obj, fn)` | `mapWithKeys((value, key) => [newKey, value])` |
| `_.assign(a, b)` | `merge(b)` |
| `_.merge(a, b)` | `replaceRecursive(b)` |
| `_.range`, `_.times` | `Collection.range`, `Collection.times` ([counting differs](#smaller-differences)) |

The [reference](/reference/) lists every method by category.

## Differences that change your results

### slice takes a length

`_.slice` takes a start and an end index. `slice` takes a start and a length, as PHP's `array_slice` does.

```ts
collect([1, 2, 3, 4, 5])
  .slice(1, 2)
  .all()
// → [2, 3]
```

`_.slice([1, 2, 3, 4, 5], 1, 3)` gives the same result.

### min and max return the value

`_.minBy` returns the item with the lowest value. `min` returns the lowest value itself. Sort and take the first item when you want the item.

```ts
collect([
  { name: 'Laptop', price: 999 },
  { name: 'Mouse', price: 29 },
])
  .min('price')
// → 29
```

`sortBy('price').first()` returns `{ name: 'Mouse', price: 29 }`.

### flatten goes all the way down

`_.flatten` removes one level of nesting. `flatten()` with no depth removes every level, like `_.flattenDeep`. Pass `1` for lodash's behavior.

```ts
collect([1, [2, [3, [4]]]])
  .flatten(1)
  .all()
// → [1, 2, [3, [4]]]
```

### union adds missing keys

`_.union` joins two lists and drops duplicates. `union` follows PHP's `+` operator: it keeps every item of the first collection and adds only the items whose keys it lacks. For lodash's result, concatenate and deduplicate.

```ts
collect([1, 2, 3])
  .concat([3, 4])
  .unique()
  .all()
// → [1, 2, 3, 4]
```

### nth takes every nth item

`_.nth(items, 2)` returns the item at index 2. `nth(2)` returns every second item. Use `get(2)` for the item at an index.

```ts
collect(['a', 'b', 'c', 'd', 'e'])
  .nth(2)
  .all()
// → ['a', 'c', 'e']
```

### Groups are collections

`_.groupBy` gives you an object of arrays. `groupBy` gives you a keyed collection of collections, so you can chain on each group. `toArray()` converts the groups to plain arrays.

```ts
collect([
  { name: 'Desk', room: 'office' },
  { name: 'Sofa', room: 'living' },
  { name: 'Lamp', room: 'office' },
])
  .groupBy('room')
  .map(group => group.count())
  .all()
// → { office: 2, living: 1 }
```

### Sort by several keys with a chain

`sortBy` takes one key or callback, and there is no `_.orderBy` with arrays of keys and directions. Sorts are stable, so chain one sort per key, starting with the last key.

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

### Smaller differences

<!-- ct:cards -->

| Difference | Detail |
| --- | --- |
| `contains` is loose | It compares with `==`, so `contains('1')` matches `1`. `_.includes` is strict. Use `containsStrict` to match. |
| `range` includes the end | `Collection.range(1, 3)` gives `[1, 2, 3]`. `_.range(1, 3)` gives `[1, 2]`. |
| `times` counts from 1 | `Collection.times(3, n => n)` gives `[1, 2, 3]`. `_.times` passes `0, 1, 2`. |
| Empty averages are null | `avg()` on an empty collection returns `null`. `_.mean([])` returns `NaN`. |
| `reverse` leaves the input alone | `_.reverse` changes the array you pass. `reverse()` returns a new collection. |
| Callbacks get the value and key | There is no third argument with the whole collection. |

## TypeScript checks the paths you pluck

`_.map(users, 'profile.emial')` compiles and returns a list of `undefined`. `pluck` checks its path against your types, so the same typo fails to compile.

```ts types
declare const users: User[]
// ---cut---
interface User {
  id: number
  profile: { email: string }
}

collect(users).pluck('profile.emial') // [!code error]
```

`where`, `groupBy` and `sortBy` accept any string today, so a typo there still compiles. The [types guide](/guide/types) covers what is inferred.

## Keep lodash for what is not a collection

collect-ts works on lists and keyed collections. It has no `debounce`, `throttle`, `cloneDeep`, `isEqual`, `get` and `set` on deep objects, or string helpers such as `camelCase`. Keep lodash for those, or use the native options where they exist, such as `structuredClone`. If you keep both, the [tree-shaking guide](/guide/tree-shaking) shows how to ship only the collect-ts methods you call.

<!-- ct:cta -->

[Browse every method by category](/reference/)
