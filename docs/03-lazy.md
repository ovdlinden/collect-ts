# Lazy Evaluation

Regular collections allocate at every step. Filter a million items, take 10, and you still allocate a million-item array.

Lazy collections don't. Each item flows through the full pipeline before the next enters. When you have 10, iteration stops.

```typescript
collect(hugeArray)
    .lazy()
    .filter(item => item.active)
    .take(10)
    .all()
// → [first 10 active items]
```

After 10 items pass the filter, the rest of `hugeArray` is never touched.

## When to use it

Use `.lazy()` when the source is large, when you'll stop early (`.take()`, `.first()`), or when the source is external. For small arrays, skip it. Generator overhead costs more than it saves.

## Creating lazy collections

```typescript
import { collect, LazyCollection } from 'collect-ts'

collect([1, 2, 3]).lazy()            // from a collection
collect.lazy([1, 2, 3])              // from an array or any iterable
collect.lazy(function* () {          // from a generator function
    yield 1
    yield 2
})

LazyCollection.range(1, 100)         // 1 to 100
LazyCollection.times(5, i => i * 2)  // 2, 4, 6, 8, 10
LazyCollection.times(Infinity)       // 1, 2, 3, … until you stop
LazyCollection.empty()
```

Pass a generator *function*, not a generator object. A generator object can only be iterated once, so `collect.lazy(gen())` throws to save you from a silently empty second pass.

## Execution

Nothing runs until you ask for results:

| Method | Pulls |
|--------|-------|
| `.all()` | Everything |
| `.first()` | One item |
| `.take(n)` | Up to n |
| `.count()`, `.sum()` | Everything |
| `for...of` | One per iteration |

`map`, `filter`, `reject`, `take`, `skip`, `takeWhile`, `takeUntil`, `skipWhile`, `skipUntil`, `flatMap` and `chunk` stream item by item. Every other Collection method works too: chainable ones are queued and run once the items are collected, and methods that return a value (`sum`, `groupBy`, `first`, …) collect the items first.

## Generators

For sources you can't load into memory, use a generator function. Each `yield` produces one value:

```typescript
function* range(start: number, end: number) {
    for (let i = start; i <= end; i++) {
        yield i
    }
}

collect.lazy(() => range(1, 1_000_000))
    .filter(n => n % 2 === 0)
    .take(10)
    .all()
// → [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]
```

The first 10 even numbers, without ever allocating a million-element array.

### Async sources

For APIs or anything async, use `async function*` with `collect.async()`:

```typescript
async function* fetchUsers() {
    let page = 1
    while (true) {
        const data = await fetch(`/api/users?page=${page}`).then(r => r.json())
        if (!data.length) return
        for (const user of data) yield user
        page++
    }
}

await collect.async(fetchUsers())
    .filter(u => u.active)
    .take(50)
    .all()
// → [first 50 active users]
```

Pages fetch on demand. If 50 active users appear by page 3, page 4 is never requested.

## Lazy-only methods

### remember()

Each terminal call re-iterates the source. `remember()` caches items as they stream through, so later passes read from the cache and only pull what is new:

```typescript
let computed = 0
const numbers = collect.lazy(function* () {
    for (let i = 1; i <= 10; i++) {
        computed++
        yield i
    }
}).remember()

numbers.take(5).all() // computed: 5
numbers.take(8).all() // computed: 8, items 1–5 come from the cache
```

### tapEach()

`each()` runs right away. `tapEach()` runs as each item is pulled:

```typescript
const logged = LazyCollection.times(Infinity).tapEach(n => console.log(n))

logged.take(3).all() // logs 1, 2, 3
```

### takeUntilTimeout()

Stop enumerating at a deadline. Useful for jobs with a time budget:

```typescript
collect.lazy(() => pendingInvoices())
    .takeUntilTimeout(new Date(Date.now() + 14 * 60 * 1000))
    .each(invoice => submit(invoice))
```

### withHeartbeat()

Call a function at an interval while a long enumeration runs, for example to extend a lock:

```typescript
collect.lazy(() => hugeExport())
    .withHeartbeat(30, () => lock.extend())
    .each(row => write(row))
```

### throttle()

Wait the given number of seconds between items. The result is an async lazy collection:

```typescript
await collect.lazy(() => urls())
    .throttle(1)
    .each(url => fetch(url))
```

## Gotchas

**Generator objects are single-use.** Pass the generator function so each pass starts fresh.

**Side effects repeat.** A generator that logs will log on every pass, unless you `remember()` it.

## What's next

- [Benchmarks](/05-benchmarks)
- [Collections Reference](/collections/)
