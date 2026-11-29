# collect-ts docs

The documentation site, built with VitePress and its own theme. It is a bun workspace with its own dependencies.

## Run it

From the repository root:

```bash
bun install
bun run docs:dev      # generate the reference and data, then start the dev server
bun run docs:build    # generate, lint, run every example, then build to .vitepress/dist
```

## How it fits together

- Pages are plain markdown that reads well on GitHub. HTML comments of the form `<!-- ct:name args -->` upgrade the block after them into a design system component on the site. `.vitepress/plugins/markdown-directives.ts` implements them and `.ai/writing.md` lists them.
- The method reference, `reference/{category}.md`, is generated from the JSDoc in `src/core/api.ts` by `scripts/generate-collection-guides.ts`. Edit the JSDoc, not the pages. `reference/index.md` is written by hand.
- Every `ts` block that ends in `// →` is live on the site: click it to edit and run it. `bun run docs:examples` runs them all and compares the results.
- Every `ts` block is also compiled with TypeScript 7 while the site builds, through the compiler's native API (`.vitepress/plugins/types`). Names show their types on hover, and blocks marked `types` print `// ^?` queries and expected errors. A block that doesn't compile fails the build; `bun run docs:types` lists them all. Shared sample data, such as `users`, is declared in `.vitepress/plugins/types/fixtures.d.ts`. It runs on Node, since the compiler's API pipe doesn't work under Bun yet.
- The theme does not extend VitePress's default theme. `.vitepress/theme/Layout.vue` is the page frame; `components/ds` holds the design system's components.
- Every color is a token in `.vitepress/theme/tokens.ts`. `plugins/tokens-css.ts` turns them into CSS variables, `theme/shiki.ts` into the code themes, and `scripts/check-tokens.ts` checks their contrast. The design system page, `design-system.md`, shows them all.
- Numbers about speed and size come from `theme/data/`: `bun run bench:docs` writes the benchmark results, `bun run build:sizes` the bundle sizes.
- Addresses from before 1.0 forward to their new pages; `config.ts` lists them.
