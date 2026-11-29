# Roadmap

Track progress via [GitHub Milestones](https://github.com/ovdlinden/collect-ts/milestones).

## 1.0: stable release

- Laravel 13.x Collection API: 170+ methods, checked against Laravel's documentation on a weekly schedule
- Modular core: one module per method, `createCollection()` for tree-shaken builds, standalone functions in `collect-ts/fn`
- LazyCollection and AsyncLazyCollection on the same method modules
- Full typing of the public API, including keyed results and higher-order messaging
- Bundler plugin for Vite, Rollup, webpack and esbuild
- ESM only, no dependencies, Node 22+, Bun and Deno; published to npm and JSR
- Documentation site with generated method reference, verified examples and a playground

## Next

- Lazy streaming for more methods (`chunkBy`, `chunkWhile`, `sliding`, `unique`)
- Map-backed storage, so keyed collections keep insertion order for numeric keys
- `createCollection()` results typed with only the methods passed, through chained calls
- Integration examples (React, Vue, Inertia.js)
