# Tree-Shaking

Full library: ~<BundleSizeInline /> gzip. A collection with four methods: ~<BundleSizeInline type="treeshaken" />.

## Use the Plugin

Add it to your bundler and write code normally. The plugin rewrites your imports at build time so only the methods you call get bundled.

::: code-group
```ts [Vite]
// vite.config.ts
import { vite as collectionPlugin } from 'collect-ts/plugin';

export default {
  plugins: [collectionPlugin()]
};
```

```ts [Rollup]
// rollup.config.js
import { rollup as collectionPlugin } from 'collect-ts/plugin';

export default {
  plugins: [collectionPlugin()]
};
```

```js [Webpack]
// webpack.config.mjs
import { webpack as collectionPlugin } from 'collect-ts/plugin';

export default {
  plugins: [collectionPlugin()]
};
```

```ts [esbuild]
import { esbuild as collectionPlugin } from 'collect-ts/plugin';

esbuild.build({
  plugins: [collectionPlugin()]
});
```
:::

That's it. Your code stays the same:

```ts
import { collect } from 'collect-ts';

collect(users)
  .filter(u => u.active)
  .groupBy('role')
  .map(group => group.pluck('name').all())
  .all();
```

The plugin transforms this to:

```ts
import { createCollection } from 'collect-ts/core';
import { allMethod } from 'collect-ts/methods/all';
import { filterMethod } from 'collect-ts/methods/filter';
import { groupByMethod } from 'collect-ts/methods/groupBy';
import { mapMethod } from 'collect-ts/methods/map';
import { pluckMethod } from 'collect-ts/methods/pluck';

const collect = createCollection([allMethod, filterMethod, groupByMethod, mapMethod, pluckMethod]);

collect(users)
  .filter(u => u.active)
  .groupBy('role')
  .map(group => group.pluck('name').all())
  .all();
```

Now your bundler sees exactly which methods are used and drops the rest.

The plugin only rewrites a file when that is safe. It leaves the file as it is when a collection outlives its chain (stored in a variable, returned or passed on while still a collection, so other code could call any method on it) or when a chain calls a method it cannot import, such as a macro. End chains in a value (`all()`, `sum()`, `first()`, …) to get the smaller bundle.

### Framework setup

::: details Next.js
```js
// next.config.mjs
import { webpack as collectionPlugin } from 'collect-ts/plugin';

export default {
  webpack: (config) => {
    config.plugins.push(collectionPlugin());
    return config;
  },
};
```
:::

::: details Nuxt 3
```ts
// nuxt.config.ts
import { vite as collectionPlugin } from 'collect-ts/plugin';

export default defineNuxtConfig({
  vite: {
    plugins: [collectionPlugin()]
  }
});
```
:::

::: details SvelteKit
```ts
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { vite as collectionPlugin } from 'collect-ts/plugin';

export default {
  plugins: [sveltekit(), collectionPlugin()]
};
```
:::

### Plugin options

```ts
collectionPlugin({
  packageName: '@my-org/collection',
  include: 'src/',
  exclude: ['legacy/'],
  debug: true,
});
```

- `packageName`: the import to rewrite, if you've aliased the package.
- `include` / `exclude`: which files to transform (a string, a RegExp or a list of them). By default every `.js`/`.ts` file outside `node_modules`.
- `debug`: log which methods were found in each file.

## Without the Plugin

Two alternatives when you can't use the plugin.

### Standalone functions

Skip the Collection wrapper entirely. Each function is <BundleSizeInline type="standalone" /> gzip.

```ts
import { filter, map, groupBy } from 'collect-ts/fn';

const active = filter(users, u => u.active);
const names = map(active, u => u.name);
const byRole = groupBy(users, 'role');
```

No chaining. Just functions over arrays.

### Manual collection

Build your own `collect` with only the methods you need:

```ts
import { createCollection } from 'collect-ts/core';
import { filterMethod } from 'collect-ts/methods/filter';
import { mapMethod } from 'collect-ts/methods/map';

const collect = createCollection([filterMethod, mapMethod]);

collect([1, 2, 3, 4, 5])
  .filter(x => x > 2)
  .map(x => x * 2);
// → [6, 8, 10]
```

Terminal methods (`all()`, `toArray()`, `count()`, `isEmpty()`) are built into CoreCollection and always available.

## Size Reference

<BundleSizeTable />

## Exports

### `collect-ts/core`

```ts
import { 
  createCollection,
  CoreCollection,
  type CollectionKind,
  type Arrayable,
  type ValueRetriever,
} from 'collect-ts/core';
```

### `collect-ts/fn`

```ts
import {
  filter, map, reduce, first, last,
  groupBy, keyBy, sortBy,
  sum, avg, min, max,
  unique, pluck, chunk, partition,
  where, whereIn,
  // ...
} from 'collect-ts/fn';
```

### `collect-ts/methods`

```ts
import { filterMethod } from 'collect-ts/methods/filter';
import { mapMethod } from 'collect-ts/methods/map';
import { groupByMethod } from 'collect-ts/methods/groupBy';
```

### `collect-ts/plugin`

```ts
import { vite, rollup, webpack, esbuild } from 'collect-ts/plugin';
```
