# Fully typed collections

The goal for 1.0: a collection's type follows the data through every call. Keys autocomplete, a wrong key or field is a compile error, and every result has the exact type the runtime returns. None of this costs anything at runtime; it only exists in the types.

This file is the spec. It describes the model, the rules each method follows, the gaps in today's types, and how the work is checked.

## What exists today

- `Collection<T, CK>`: the item type `T`, and whether the collection is a list or keyed (`CK` is `'array'` or `'assoc'`).
- `CollectionKey<CK>`: `number` keys for lists, `string` for keyed collections. Callbacks in about half the methods use it.
- `Path<T>` and `PathValue<T, P>`: dot-notation paths into items, up to 6 levels deep. Only `pluck` uses them.
- Type-guard narrowing on `filter`, `reject`, `first`, `last`, `sole`, `firstOrFail` and `partition`.
- `createCollection([...])` returns a collection type with only the imported methods.

There are no type tests. `tsc` checks that the library compiles, not that its types are right.

## Gaps

These were all confirmed with `tsc` against `src`.

1. **Types lie about keyed results.** Many methods return `Collection<T>`, which defaults to a list, even when the runtime keeps the keys. `collect({ b: 2, a: 1 }).only(['a']).all()` is typed `number[]` but returns `{ a: 1 }`. The same goes for `take`, `unique`, `slice`, `skip`, `except`, `sortBy` and others.
2. **The collection's own keys are unknown.** `collect({ name: 'Taylor' }).get('nope')` compiles, and editors have no keys to suggest.
3. **Field names are unchecked strings.** `users.sum('name')`, `users.groupBy('nope')`, `users.sortBy('nope')` and `users.where('age', '>', 'x')` all compile. `ValueRetriever<T, R>` accepts any `string`.
4. **Values are not checked against their field.** `where`, `whereIn` and `firstWhere` take `unknown` values.
5. **No narrowing from data checks.** `filter()` without a callback, `whereNotNull('email')` and `where('role', 'admin')` return the same type they got.
6. **Reshaped keys are lost.** `groupBy`, `keyBy`, `countBy`, `flip`, `mapWithKeys`, `combine` and `pluck(value, key)` return `Record<string, …>`, even when the new keys are known.
7. **Callback keys are inconsistent.** About 40 methods type the callback key as `string`, also for lists.
8. **`keys()` is `Collection<string>`**, also for lists, whose keys are numbers.

Found along the way, to check against Laravel: `collect({ b: 2, a: 1, c: 3 }).sort().all()` returns `[1, 2, 3]`, while `take`, `only` and `unique` keep the keys. Laravel's `sort` keeps keys.

## The model

A collection's type carries three things:

- **Items**: what each value is.
- **Keys**: which keys exist. Positions for lists, names for keyed collections.
- **Shape**: list or keyed. This decides whether `all()` returns an array or an object.

Keyed collections carry their full shape, so each key keeps its own value type:

```ts
const user = collect({ name: 'Taylor', age: 30 })
// Collection<string | number, 'assoc', { name: string; age: number }>

user.get('age')     // number
user.get('nope')    // error: '"nope"' is not assignable to '"name" | "age"'
user.only(['name']) // Collection<string, 'assoc', { name: string }>
```

Lists keep today's simple form: `Collection<User>` still means a list of users, so annotations people already write keep working.

### Type parameters

```ts
interface Collection<T, CK extends CollectionKind = 'array', S = DefaultShape<T, CK>>
// DefaultShape<T, 'array'> = T[]
// DefaultShape<T, 'assoc'> = Record<string, T>
```

- `T` stays the item type, so `map`, `filter` and callbacks read the same as today.
- `S` is the shape. For a list it is `T[]`. For a keyed collection it is the object type, or `Record<string, T>` when the keys are not known.
- `K`, the key type, is derived: `number` for lists, `keyof S & string` for keyed collections.

Each method keeps `T`, `CK` and `S` in step. A helper type does that, so method signatures stay short.

### What each method does to the type

Every method is one of five kinds:

| Kind | What the result type does | Examples |
|---|---|---|
| Keep | Same items, keys and shape | `sortBy`, `unique`, `each`, `tap` |
| Narrow | Fewer possible items or fewer keys | `filter`, `whereNotNull`, `only`, `take` |
| Change items | New item type, same keys | `map`, `pluck`, `mapInto` |
| Change keys | New keys computed from the data | `keyBy`, `groupBy`, `flip`, `countBy` |
| Return a value | Exact type of the value | `get`, `sum`, `first`, `all`, `count` |

Narrowing keys on a keyed collection makes the shape partial when the runtime can't know which keys survive: `filter` and `take` give `Partial<S>`. `only` and `except` give `Pick<S, K>` and `Omit<S, K>`, because the keys are named.

### Rules

1. **Field names are paths.** Every place that takes a field name takes `Path<T>`, or a path filtered by value type:
   - `NumberPath<T>`: paths whose value is a number. Used by `sum`, `avg`, `min`, `max`, `median` and `whereBetween`.
   - `KeyPath<T>`: paths whose value can be a key (`string`, `number`, `boolean`, `null`). Used by `groupBy`, `keyBy`, `countBy` and `pluck(value, key)`.
   - `Path<T>` for everything else: `sortBy`, `unique`, `where`, `whereIn`, `whereNull`, `firstWhere`, `implode`, `contains`, `every`, `partition`, `sole`, `firstOrFail`.
2. **Values match their field.** `where(path, value)` and `where(path, op, value)` take `PathValue<T, P>`. `whereIn` takes `PathValue<T, P>[]`.
3. **Checks narrow.**
   - `filter()` without a callback removes `null`, `undefined`, `false`, `0` and `''` from `T`.
   - `whereNotNull(path)` makes that field non-null. `whereNull(path)` makes it `null | undefined`.
   - `where(path, value)` and `firstWhere(path, value)` with a literal value narrow a union: `where('role', 'admin')` on `Admin | Guest` gives `Admin`. This needs a `const` type parameter on the value only.
4. **Reshaped keys are computed.** When the new keys are literal types they are kept, otherwise they fall back to `string`:
   - `keyBy('id')`: keys are the values of `id`.
   - `groupBy('role')`: `Record<role, Collection<T>>`.
   - `countBy('role')`: `Record<role, number>`.
   - `mapWithKeys(fn)`: the callback returns `[K, V]`, the result is `Record<K, V>`.
   - `flip()`: values become keys and keys become values.
   - `combine(values)`: this collection's items become the keys.
   - `pluck(value, key)`: `Record<key value, value value>`.
5. **Merging follows the runtime.** `merge` and `replace` let the right side win (`Omit<S, keyof S2> & S2`). `union` lets the left side win. On lists, `merge` appends and the item type becomes `T | U`.
6. **Callback keys are the real keys.** Every callback gets `key: K`: `number` for lists, `'name' | 'age'` for keyed collections.
7. **Mutating methods return the new type.** `put`, `forget`, `push` and `prepend` return a collection with the updated shape. The variable you called them on keeps its old type, because TypeScript can't change a variable's type in place. The docs should say to use the returned value.
8. **Values are not made literal by default.** `collect({ role: 'admin' })` gives `role: string`, like TypeScript's own object literals. Keys are always known. Use `as const` for literal values.
9. **Hovers stay readable.** Public result shapes go through a flattening helper, so a hover shows `{ name: string; age: number }`, not a stack of conditional types.
10. **Unknown stays honest.** Data typed `Record<string, …>`, `any` or `unknown`, and paths built at runtime, fall back to `string` keys and `unknown` values. Nothing claims more than it knows.

The same rules apply to `LazyCollection`, `AsyncLazyCollection`, collections from `createCollection([...])`, and `CollectionMacros`.

## Per method

"Today" is the current return or parameter type where it matters. "Target" is the type after this work. Methods marked "no change" are already exact.

### Keep

Same items, keys and shape. All of these return `Collection<T, CK, S>`; most return `Collection<T>` today (gap 1).

| Method | Today | Target |
|---|---|---|
| `sort`, `sortDesc`, `sortKeys`, `sortKeysDesc`, `sortKeysUsing`, `reverse`, `shuffle` | `Collection<T>` | Same `CK` and `S` |
| `sortBy`, `sortByDesc` | `ValueRetriever<T, unknown>` (any string) | `Path<T>` or callback, same `CK` and `S` |
| `unique`, `uniqueStrict`, `duplicates`, `duplicatesStrict` | Any string, `Collection<T>` | `Path<T>` or callback, `Partial<S>` |
| `each`, `eachSpread`, `tap`, `dump`, `transform` | `this`, callback key `string` | `this`, callback key `K` |
| `collect`, `toBase` | `Collection<T>` | Same `CK` and `S` |
| `ensure` | `this` | Narrows `T` to the given type(s) |
| `multiply` | `Collection<T>` | List of `T` |
| `pad` | `Collection<T>` | List of `T` |
| `when`, `unless`, `whenEmpty`, `whenNotEmpty`, `unlessEmpty`, `unlessNotEmpty` | `this \| U` | No change |
| `pipe`, `pipeInto`, `pipeThrough` | `U` | No change |

### Narrow

Fewer items or fewer keys.

| Method | Today | Target |
|---|---|---|
| `filter` | Guard narrows; no callback keeps `T` | No callback: `Truthy<T>`. Keyed: `Partial<S>` |
| `reject` | Guard narrows | Keyed: `Partial<S>` |
| `where`, `whereStrict` | `key: string`, `value: unknown` | `Path<T>`, `PathValue<T, P>`, literal narrows unions |
| `whereIn`, `whereInStrict`, `whereNotIn`, `whereNotInStrict` | `key: string`, `values: unknown[]` | `Path<T>`, `PathValue<T, P>[]`. `whereIn` with literals narrows |
| `whereBetween`, `whereNotBetween` | `key: string` | `NumberPath<T>` |
| `whereNull`, `whereNotNull` | `key?: string`, no narrowing | `Path<T>`, narrows the field |
| `whereInstanceOf` | Returns a list | Keeps `CK`, `Partial<S>` |
| `only` | `(string \| number)[]`, returns a list | `K[]`, `Pick<S, K>` |
| `except` | `(string \| number)[]`, returns a list | `K[]`, `Omit<S, K>` |
| `select` | `Partial<T>` | `Pick<T, P>` for the given fields |
| `take`, `skip`, `slice`, `nth`, `forPage`, `splice` | `Collection<T>` | Same `CK`, `Partial<S>` |
| `takeUntil`, `takeWhile`, `skipUntil`, `skipWhile` | Callback key `string` | Callback key `K`, same `CK`, `Partial<S>` |
| `diff`, `diffUsing`, `diffAssoc`, `diffAssocUsing`, `intersect`, `intersectUsing`, `intersectAssoc`, `intersectAssocUsing` | Keeps `CK` | `Partial<S>` |
| `diffKeys`, `diffKeysUsing` | Keeps `CK` | `Omit<S, keyof Other>` |
| `intersectByKeys` | Keeps `CK` | `Pick<S, keyof Other>` |
| `forget` | `this` | `Omit<S, K>` (rule 7) |
| `partition` | Guard narrows; key `string` | `Path<T>` form, callback key `K` |

### Change items

New item type, same keys.

| Method | Today | Target |
|---|---|---|
| `map` | `Collection<U, CK>` | Keyed: `{ [k in keyof S]: U }` |
| `mapInto` | `Collection<U, CK>` | Same as `map` |
| `mapSpread` | `...args: unknown[]` | Spreads `T` when `T` is a tuple |
| `flatMap` | `Collection<U, CK>` | List of `U` |
| `pluck(path)` | `PathValue<T, P>` | No change for lists; keyed: mapped shape |
| `collapse`, `flatten` | `Collapse<T>`, `FlattenDepth` | No change |
| `collapseWithKeys` | `Collection<unknown>` | Keyed, merged shape of the inner items |
| `chunk`, `chunkBy`, `chunkWhile`, `split`, `splitIn`, `sliding` | `Collection<Collection<T>>` | Inner collections keep `CK` when `preserveKeys` |
| `zip` | `Collection<Collection<T \| U>>` | Tuples: `Collection<[T, U, …]>` |
| `crossJoin` | `(T \| U)[]` | Tuples: `[T, U, …]` |
| `values` | `Collection<T>` | List of `T` |
| `dot` | `Collection<unknown>` | Keyed: dotted paths of `S` with their value types |
| `undot` | `Collection<unknown>` | Keyed: nested shape from dotted keys |
| `with` | `WithCollection<T, U>` | No change |

### Change keys

New keys computed from the data (rule 4).

| Method | Today | Target |
|---|---|---|
| `keyBy` | Any string, `Collection<T, 'assoc'>` | `KeyPath<T>`, `Record<PathValue, T>` |
| `groupBy` | Any string, `Collection<Collection<T>, 'assoc'>` | `KeyPath<T>`, `Record<PathValue, Collection<T>>` |
| `countBy` | Any string, `Collection<number, 'assoc'>` | `KeyPath<T>`, `Record<PathValue, number>` |
| `mapWithKeys` | `[string, U]` | `[K2, U]`, `Record<K2, U>` |
| `mapToDictionary` | `[string, U]` | `[K2, U]`, `Record<K2, U[]>` |
| `mapToGroups` | `[K, V]`, `Collection<Collection<V>, 'assoc'>` | `Record<K, Collection<V>>` |
| `pluck(path, key)` | `Collection<PathValue<T, P>, 'assoc'>` | `Record<PathValue<T, K>, PathValue<T, P>>` |
| `flip` | `Collection<string, 'assoc'>` | Values become keys, keys become values |
| `combine` | `Collection<U, 'assoc'>` | `Record<T, U>` when `T` is a key type |
| `keys` | `Collection<string>` | List of `K` |
| `merge`, `replace` | Keeps `S` | `Omit<S, keyof S2> & S2`; lists append |
| `mergeRecursive`, `replaceRecursive` | `Collection<unknown, CK>` | Deep merge of both shapes |
| `union` | Keeps `S` | `Omit<S2, keyof S> & S` |
| `concat` | `Collection<T>` | List of `T \| U` |
| `put` | `this` | `S & Record<K2, V>` (rule 7) |
| `push`, `add`, `unshift` | `this`, `T` only | List of `T \| U` (rule 7) |
| `prepend` | `this` | Keyed with a key: adds it to `S` |
| `pop`, `shift` | `T \| null` or a list | No change |

### Return a value

| Method | Today | Target |
|---|---|---|
| `all` | `T[]` or `Record<string, T>` | `S` |
| `toArray` | `T[]` | List of `T` |
| `get`, `offsetGet` | `key: string \| number`, `T` | `K`, `S[K]`; with default `S[K] \| D` |
| `getOrPut` | `key: string \| number` | `K`, `S[K]` |
| `pull` | `key: string \| number` | `K`, `S[K]` (rule 7 for the removed key) |
| `has`, `hasAny`, `offsetExists` | `string \| number` | `K` |
| `value` | `keyof T` | `Path<T>`, `PathValue<T, P>` |
| `first`, `last`, `firstOrFail`, `sole` | Guard narrows; callback key `string`; string key unchecked | Callback key `K`, `Path<T>` forms |
| `firstWhere` | `key: string`, `unknown` | `Path<T>`, `PathValue`, literal narrows |
| `search` | `CollectionKey<CK> \| false` | `K \| false` |
| `before`, `after` | `T \| null`, callback key `string` | Callback key `K` |
| `random` | `T \| Collection<T>` | Overloads: no argument gives `T`, a number gives a list |
| `sum` | Any string | `NumberPath<T>` or callback; `T` must be `number` without a key |
| `avg`, `average`, `min`, `max`, `median` | Any string | `NumberPath<T>` or callback |
| `mode` | `key?: string` | `Path<T>`, returns `PathValue[]` |
| `percentage` | Callback key `CollectionKey` | Callback key `K` |
| `implode` | Any string | `Path<T>` or callback |
| `join`, `toString`, `toJson`, `toPrettyJson` | `string` | No change |
| `contains`, `containsStrict`, `doesntContain`, `doesntContainStrict`, `some`, `every` | `T \| string \| callback`, `unknown` values | `Path<T>` with `PathValue`, callback key `K` |
| `hasMany`, `hasSole`, `containsOneItem` | Any string | `Path<T>`, callback key `K` |
| `reduce`, `reduceWithKeys`, `reduceInto`, `reduceSpread` | Callback key `string` | Callback key `K` |
| `count`, `isEmpty`, `isNotEmpty` | Exact | No change |
| `lazy`, `lazyFirst` | `ProxiedLazyCollection<T>` | Carries `CK` and `S` |
| `dd` | `never` | No change |
| `offsetSet`, `offsetUnset` | `void` | Key `K` |

## How it is checked

**Type tests.** Every method gets type assertions next to its runtime tests, using Vitest's `expectTypeOf`, run by `vitest --typecheck`. Each gap above gets a test that fails today.

**Docs examples.** JSDoc examples can state their type under the value: `// → { a: 1 }` and `// : Collection<number, 'assoc', { a: number }>`. `docs:examples` already checks the value and would check the type through the TypeScript API. The docs can then show inferred types with Shiki's twoslash.

**Type performance.** Runtime cost is zero, so the budget is type-check time. Today's baseline is 178,617 instantiations and a 0.12s check of `src` with TypeScript 7. A fixture with long chains over large object types is measured with `--extendedDiagnostics` in CI, and the check fails when instantiations grow more than 20% over the recorded baseline. Editor latency is the real risk, so the fixture favors long chains over many small calls.

## Order of work

1. Add the type-test setup and a failing test for each gap.
2. Fix gap 1 (keyed results typed as lists). This is a correctness bug and needs no new type parameter.
3. Introduce `S`, keyed shapes, and key-aware `get`, `has`, `only`, `except`, `pull` and `getOrPut`.
4. Switch field names to paths and check values against them (gaps 3 and 4).
5. Add narrowing (gap 5).
6. Compute reshaped keys (gap 6).
7. Make callback keys consistent and fix `keys()` (gaps 7 and 8).
8. Apply everything to lazy, async, tree-shaken collections and macros.
9. Add typed docs examples and twoslash, and update the TypeScript guide.

Each step lands with its type tests and stays within the performance budget.

## Out of scope

- Tracking how many items a collection has (empty, one, many).
- Keys built at runtime, such as `` get(`user.${field}`) ``.
- Literal values by default (rule 8).
