---
title: Quick start
description: Install collect-ts, write your first chain and set up the bundler plugin.
---

# Quick start

Install the package, wrap an array in `collect()` and chain methods on it. This page also sets up the bundler plugin, so your build ships only the methods you call.

## Install the package

<!-- ct:replace <InstallTabs /> -->
::: code-group

```bash [bun]
bun add collect-ts
```

```bash [npm]
npm install collect-ts
```

```bash [pnpm]
pnpm add collect-ts
```

```bash [yarn]
yarn add collect-ts
```

```bash [deno]
deno add jsr:@ovdlinden/collect-ts
```

:::

## Wrap an array and chain methods

`collect()` takes an array and returns a collection. Each method returns a new collection, so you can keep chaining. A method like `sum()` ends the chain with a value.

```ts
import { collect } from 'collect-ts'

collect([1, 2, 3, 4, 5])
  .filter(n => n > 2)
  .map(n => n * 2)
  .sum()
// → 24
```

## Name a key instead of writing a callback

Many methods take a key where you would otherwise write a callback. Call `all()` to get a plain array back.

```ts
const users = [
  { name: 'Taylor', email: 'taylor@example.com', active: true },
  { name: 'Abigail', email: 'abigail@example.com', active: false },
  { name: 'James', email: 'james@example.com', active: true },
]

collect(users).where('active', true).pluck('email').all()
// → ['taylor@example.com', 'james@example.com']
```

The methods and their arguments match Laravel's Collection. If you know them from PHP, you know them here.

## Add the plugin to ship only what you use

The plugin rewrites your imports at build time, so the bundle holds only the methods you call. The full library is <BundleSizeInline /> gzipped. A chain of four methods is <BundleSizeInline type="treeshaken" />.

::: code-group

```ts [Vite]
import { vite as collectionPlugin } from 'collect-ts/plugin'

export default { plugins: [collectionPlugin()] }
```

```ts [Rollup]
import { rollup as collectionPlugin } from 'collect-ts/plugin'

export default { plugins: [collectionPlugin()] }
```

```js [Webpack]
import { webpack as collectionPlugin } from 'collect-ts/plugin'

export default { plugins: [collectionPlugin()] }
```

```ts [esbuild]
import { esbuild as collectionPlugin } from 'collect-ts/plugin'

await esbuild.build({ plugins: [collectionPlugin()] })
```

:::

Your code stays the same. The [tree-shaking guide](/guide/tree-shaking) covers Next.js, Nuxt, SvelteKit, the plugin options and builds without a plugin.

## Find the method you need

The [reference](/reference/) lists every method by what it does: finding, filtering, transforming, grouping and more. Its examples are editable and run in your browser, and the [playground](/playground) runs your own code.

<!-- ct:cta -->
Next, see how the [types follow your data](/guide/types) through every call.
