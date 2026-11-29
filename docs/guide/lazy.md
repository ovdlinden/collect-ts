---
title: Lazy collections
description: Process large, endless or streamed data one item at a time, and stop as soon as you have enough.
---

# Lazy collections

A lazy collection sends each item through the whole chain before it reads the next one, and stops when the chain has what it needs. Use it for large sources, endless sequences and chains that end early.

## A lazy chain stops when it has enough

A regular collection runs each step over every item and builds a new array in between. Take 5 items from 1,000 and the first two steps still handle all 1,000.

<!-- ct:rail title="Eager" note="Example counts." -->
1. `collect(numbers)` 1,000
2. `.map(n => n * 2)` 1,000
3. `.filter(n => n % 3 === 0)` 1,000
4. `.take(5)` 333
5. `.all()` 5

Add `.lazy()` and each item passes through `map`, `filter` and `take` before the next one starts. Once `take` has 5 items, iteration stops. The source is read 15 times instead of 1,000.

<!-- ct:rail lazy title="Lazy" note="Example counts." -->
1. `collect(numbers).lazy()` 15
2. `.map(n => n * 2)` 15
3. `.filter(n => n % 3 === 0)` 15
4. `.take(5)` 5
5. `.all()` 5

```ts
const numbers = Array.from({ length: 1000 }, (_, i) => i + 1)

collect(numbers)
  .lazy()
  .map(n => n * 2)
  .filter(n => n % 3 === 0)
  .take(5)
  .all()
// → [6, 12, 18, 24, 30]
```

<!-- ct:replace <LazyReadout /> -->
In the benchmarks, taking 10 items from 1,000,000 runs orders of magnitude faster lazily than with an eager chain, which builds every step first.

## Use it when you stop early or the source is large

Reach for `.lazy()` when the source is large, when the chain ends early with `take()` or `first()`, or when the items come from a generator or an external source.

Skip it for small arrays and for chains that use every item. Pulling items through generators costs more per item than a loop over an array, so a lazy chain that reads everything is slower than the eager one. The [performance guide](/guide/performance) has the numbers.

## Create a lazy collection from any source

| Call | Items |
| --- | --- |
| `collect([1, 2, 3]).lazy()` | The items of an existing collection |
| `collect.lazy([1, 2, 3])` | The items of an array or any iterable |
| `collect.lazy(function* () { ... })` | What the generator function yields |
| `LazyCollection.range(1, 100)` | 1 to 100 |
| `LazyCollection.times(5, i => i * 2)` | 2, 4, 6, 8, 10 |
| `LazyCollection.times(Infinity)` | 1, 2, 3 and on, until you stop |
| `LazyCollection.empty()` | No items |

Pass a generator function, not a generator object. A generator object can be read only once, so a second pass would be silently empty. `collect.lazy(gen())` throws an error that tells you to pass the function instead.

## Nothing runs until you ask for a result

Building the chain does no work. The work starts when you ask for a result, and the result decides how many items are read.

| Call | Reads |
| --- | --- |
| `all()` | Every item |
| `first()` | Up to the first match |
| `take(n)` | Up to n items |
| `count()`, `sum()` | Every item |
| `for...of` | One item per loop, until you `break` |

`map`, `filter`, `reject`, `take`, `skip`, `takeWhile`, `takeUntil`, `skipWhile`, `skipUntil`, `flatMap` and `chunk` stream item by item. Every other collection method works too. Chainable ones are queued and run once the items are collected. Methods that return a value, such as `sum` and `groupBy`, collect the items first.

## Generators feed sources you cannot hold in memory

A generator function produces one value per `yield`, only when the chain asks for it. Here the first 10 even numbers come out of a range of a million, and no million-item array is ever built.

```ts
function* range(start: number, end: number) {
  for (let i = start; i <= end; i++) yield i
}

collect.lazy(() => range(1, 1_000_000))
  .filter(n => n % 2 === 0)
  .take(10)
  .all()
// → [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]
```

## Async sources run through `collect.async()`

For APIs and other async sources, pass an `async function*` to `collect.async()`. The chain is the same, and the result is a promise.

```ts static
async function* fetchUsers() {
  for (let page = 1; ; page++) {
    const users = await fetch(`/api/users?page=${page}`).then(r => r.json())
    if (!users.length) return
    yield* users
  }
}

await collect.async(fetchUsers).filter(u => u.active).take(50).all()
```

`collect.async()` reads the source to the end before it runs the chain. `take(50)` limits the result, not the number of pages fetched. When you need to stop fetching early, stop inside the generator.

## Cache a source with `remember()`

Each result reads the source again. `remember()` caches items as they stream through, so a later pass reads the cache and only pulls the items it has not seen.

```ts
let computed = 0
const numbers = collect.lazy(function* () {
  for (let i = 1; i <= 10; i++) yield ++computed
}).remember()

numbers.take(5).all()
numbers.take(8).all()
computed
// → 8
```

The first pass computes 5 items. The second reads those 5 from the cache and computes 3 more.

## Run code per item with `tapEach()`

`each()` runs over every item right away. `tapEach()` runs as each item is pulled, so it works on an endless source.

```ts
const seen: number[] = []

LazyCollection.times(Infinity).tapEach(n => seen.push(n)).take(3).all()
seen
// → [1, 2, 3]
```

## Long jobs get a deadline, a heartbeat and a pace

`takeUntilTimeout()` stops reading at a deadline. Pass a `Date` or a number of seconds. Use it for jobs with a time budget, such as a scheduled task that must finish within 15 minutes.

```ts static
collect.lazy(() => pendingInvoices())
  .takeUntilTimeout(14 * 60)
  .each(invoice => submit(invoice))
```

`withHeartbeat()` calls a function every given number of seconds while the items stream, for example to extend a lock.

```ts static
collect.lazy(() => exportRows())
  .withHeartbeat(30, () => lock.extend())
  .each(row => write(row))
```

`throttle()` waits the given number of seconds between items. The result is an async lazy collection, so you `await` it.

```ts static
await collect.lazy(() => urls())
  .throttle(1)
  .each(url => fetch(url))
```

## Every pass starts from the source

A lazy collection does not store its items. Each result runs the chain from the source again, and that has two effects:

- A generator object is spent after one pass. Pass the generator function so each pass starts fresh.
- Side effects in the source repeat on every pass. A generator that logs, logs again each time, unless you `remember()` it.

<!-- ct:cta -->
Next, see [common patterns](/guide/patterns) for sorting, grouping and reshaping data.
