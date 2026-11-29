---
title: Tree-shaking
description: Ship only the collection methods you call, with the bundler plugin or by importing methods yourself.
---

# Tree-shaking

The full library is <BundleSizeInline /> gzipped. With the bundler plugin, a collection that uses four methods is <BundleSizeInline type="treeshaken" />, and you change no code to get there.

## Add the plugin and keep your code

Add the plugin to your bundler config. At build time it rewrites your `collect-ts` imports so only the methods you call end up in the bundle.

::: code-group

```ts [Vite]
import { vite as collectionPlugin } from 'collect-ts/plugin'

export default {
  plugins: [collectionPlugin()],
}
```

```ts [Rollup]
import { rollup as collectionPlugin } from 'collect-ts/plugin'

export default {
  plugins: [collectionPlugin()],
}
```

```js [Webpack]
import { webpack as collectionPlugin } from 'collect-ts/plugin'

export default {
  plugins: [collectionPlugin()],
}
```

```ts [esbuild]
import { esbuild as collectionPlugin } from 'collect-ts/plugin'

await esbuild.build({
  plugins: [collectionPlugin()],
})
```

:::

The config files are `vite.config.ts`, `rollup.config.js` and `webpack.config.mjs`. The package is ESM only, so a webpack config uses `import`, not `require`.

## The plugin imports each method you call

You write the same code as without the plugin:

```ts static
import { collect } from 'collect-ts'

collect(users)
  .filter(u => u.active)
  .groupBy('role')
  .map(group => group.pluck('name').all())
  .all()
```

The plugin finds the five methods in the chain and turns the file into this:

```ts static
import { createCollection } from 'collect-ts/core'
import { allMethod } from 'collect-ts/methods/all'
import { filterMethod } from 'collect-ts/methods/filter'
import { groupByMethod } from 'collect-ts/methods/groupBy'
import { mapMethod } from 'collect-ts/methods/map'
import { pluckMethod } from 'collect-ts/methods/pluck'

const collect = createCollection([allMethod, filterMethod, groupByMethod, mapMethod, pluckMethod])
```

The rest of the file stays as it was. Your bundler now sees which methods are used and drops the others.

## End chains in a value to get the small bundle

The plugin only rewrites a file when that is safe. It leaves the file as it is in two cases:

- A collection outlives its chain. It is stored in a variable, returned or passed on while still a collection, so other code could call any method on it.
- A chain calls a method the plugin cannot import, such as a [macro](/guide/extending).

End each chain in a value, such as `all()`, `sum()` or `first()`, and the file gets the smaller bundle.

## Set it up in your framework

::: details Next.js

```js
import { webpack as collectionPlugin } from 'collect-ts/plugin'

export default {
  webpack: (config) => {
    config.plugins.push(collectionPlugin())
    return config
  },
}
```

This goes in `next.config.mjs`.

:::

::: details Nuxt

```ts static
import { vite as collectionPlugin } from 'collect-ts/plugin'

export default defineNuxtConfig({
  vite: {
    plugins: [collectionPlugin()],
  },
})
```

This goes in `nuxt.config.ts`.

:::

::: details SvelteKit

```ts static
import { sveltekit } from '@sveltejs/kit/vite'
import { vite as collectionPlugin } from 'collect-ts/plugin'

export default {
  plugins: [sveltekit(), collectionPlugin()],
}
```

This goes in `vite.config.ts`.

:::

## Plugin options

```ts static
collectionPlugin({
  packageName: '@my-org/collection',
  include: 'src/',
  exclude: ['legacy/'],
  debug: true,
  sourcemap: true,
})
```

| Option | What it does |
| --- | --- |
| `packageName` | The import to rewrite, when you use the package under another name. Defaults to `collect-ts`. |
| `include`, `exclude` | Which files to transform: a string the path contains, a RegExp, or a list of them. Defaults to every `.js`, `.jsx`, `.ts` and `.tsx` file outside `node_modules`. |
| `debug` | Logs each transformed file and the methods found in it. |
| `sourcemap` | Adds source maps to the transformed files. |

The webpack plugin reads only `packageName` and `sourcemap`, and transforms every script file outside `node_modules`. The esbuild plugin ignores `include` and `exclude` and also skips `node_modules`.

## Import functions when you do not need a chain

When you cannot use the plugin, `collect-ts/fn` has standalone functions that take an array and return a plain result. Each one is about <BundleSizeInline type="standalone" /> gzipped. You give up chaining.

```ts static
import { filter, groupBy, map } from 'collect-ts/fn'

const active = filter(users, u => u.active)
const names = map(active, u => u.name)
const byRole = groupBy(users, 'role')
```

`collect-ts/fn` has these functions:

- `avg`
- `chunk`
- `collapse`
- `concat`
- `contains`
- `count`
- `countBy`
- `every`
- `except`
- `filter`
- `first`
- `flatMap`
- `flatten`
- `flip`
- `groupBy`
- `join`
- `keyBy`
- `keys`
- `last`
- `map`
- `max`
- `merge`
- `min`
- `only`
- `partition`
- `pluck`
- `reduce`
- `reject`
- `reverse`
- `shuffle`
- `skip`
- `slice`
- `some`
- `sortBy`
- `sum`
- `take`
- `unique`
- `values`
- `where`
- `whereIn`
- `whereNotIn`

## Build your own `collect()` from the methods you pick

To keep chaining without the plugin, do by hand what the plugin does. Import `createCollection` and the methods you need, and build a `collect` from them.

```ts static
import { createCollection } from 'collect-ts/core'
import { filterMethod } from 'collect-ts/methods/filter'
import { mapMethod } from 'collect-ts/methods/map'

const collect = createCollection([filterMethod, mapMethod])

collect([1, 2, 3, 4, 5]).filter(x => x > 2).map(x => x * 2).all()
// → [6, 8, 10]
```

Every collection has `all()`, `toArray()`, `count()`, `isEmpty()`, `isNotEmpty()` and `toJson()` built in, so you never import those. The type of the result has only the methods you passed in, so the editor offers nothing you did not import.

## Compare the sizes

<!-- ct:sizes -->
| Approach | Size (gzip) |
| --- | --- |
| Full library | 16 KB |
| Plugin, four methods | 2.8 KB |
| Standalone function | ~135 B each |

## What each entry point exports

| Import from | What you get |
| --- | --- |
| `collect-ts` | `collect`, `Collection`, `LazyCollection`, the exceptions and the types |
| `collect-ts/core` | `createCollection`, `CoreCollection` and the core types, such as `CollectionKind`, `Arrayable` and `ValueRetriever` |
| `collect-ts/methods/{name}` | One method to pass to `createCollection`, such as `filterMethod` from `collect-ts/methods/filter` |
| `collect-ts/fn` | The standalone functions |
| `collect-ts/plugin` | `vite`, `rollup`, `webpack` and `esbuild` |

<!-- ct:cta -->
Next, add your own methods to collections with [macros](/guide/extending).
