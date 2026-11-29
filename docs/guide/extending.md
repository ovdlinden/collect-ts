---
title: Extending
description: Add your own methods to collections with macros, and type them with module augmentation.
---

# Extending

A macro adds your own method to every collection at runtime. You register it once at startup, call it like any other method, and declare its type so the compiler knows it exists.

## Register a macro with `Collection.macro()`

`Collection.macro()` takes a name and a function. Inside the function, `this` is the collection, so you can call its other methods. This works like Laravel's `Collection::macro()`.

```ts
Collection.macro('toUpper', function (this: Collection<string>) {
  return this.map(value => value.toUpperCase())
})

collect(['first', 'second']).toUpper().all()
// → ['FIRST', 'SECOND']
```

Register your macros when your app starts, before any code calls them. They apply to every collection made with `collect()`.

## Macros can take arguments

The arguments you pass to the call arrive after `this`.

```ts
Collection.macro('multiply', function (this: Collection<number>, factor: number) {
  return this.map(value => value * factor)
})

collect([1, 2, 3]).multiply(10).all()
// → [10, 20, 30]
```

## Declare the type so the call compiles

TypeScript does not see methods added at runtime. Declare each macro on the `CollectionMacros` interface, and the call compiles with the right return type. The type parameter must be named `_T`, as in the library's own declaration.

```ts static
import type { ProxiedCollection, ProxiedLazyCollection } from 'collect-ts'

declare module 'collect-ts' {
  interface CollectionMacros<_T> {
    toUpper: () => ProxiedCollection<string>
    multiply: (factor: number) => ProxiedCollection<number>
  }
  interface LazyCollectionMacros<_T> {
    double: () => ProxiedLazyCollection<number>
  }
}
```

With this in place, `collect(['a']).toUpper().all()` is typed `string[]`. Put the declaration in a `.d.ts` file or next to the code that registers the macros.

## Check and clear macros

`Collection.hasMacro()` tells you whether a macro is registered. `Collection.flushMacros()` removes all of them, which is useful between tests.

```ts
Collection.macro('toUpper', function (this: Collection<string>) {
  return this.map(value => value.toUpperCase())
})
Collection.flushMacros()

Collection.hasMacro('toUpper')
// → false
```

## Lazy and async collections have their own macros

`LazyCollection.macro()` and `AsyncLazyCollection.macro()` register methods for lazy and async lazy collections, with the same `hasMacro()` and `flushMacros()`. Each class keeps its own list.

```ts
LazyCollection.macro('double', function (this: LazyCollection<number>) {
  return this.map(n => n * 2)
})

LazyCollection.range(1, 3).double().all()
// → [2, 4, 6]
```

Declare their types the same way, on `LazyCollectionMacros` for lazy collections and `AsyncCollectionMacros` for async ones.

A `Collection` macro also works on a lazy collection. It collects the items first and returns a regular collection. A `LazyCollection` macro does not reach regular collections.

## Macros need the full collection

Collections built with `createCollection()` from `collect-ts/core` do not see macros. The tree-shaking plugin knows this and leaves a file unchanged when one of its chains calls a macro. Those files use the full `collect()`, so the macro works, but they do not get the smaller bundle. See [tree-shaking](/guide/tree-shaking) for how the plugin decides.

<!-- ct:cta -->
Next, see where collect-ts is fast and where it is not in the [performance guide](/guide/performance).
