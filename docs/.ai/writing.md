# Writing the collect-ts docs

How the docs read and how a page is put together. `docs/scripts/lint-docs.ts` checks the rules it can; the rest is on the writer.

## Voice

Write like a colleague explaining the library across a desk: plain, short, concrete.

- Short declarative sentences. One idea per sentence. A paragraph is two to four sentences.
- Address the reader as "you". Say what happens, not what "may" happen: "Pass a key" over "You may pass a key".
- Show, then tell. Put the example first when the example says it better.
- Name things by what the reader recognizes: "a keyed collection", not "an assoc-mode instance".
- No marketing words: no "powerful", "blazing", "seamless", "simply", "just", "easy", "elegant". Let numbers and examples make the case.
- No hedging and no filler: no "it's worth noting", "basically", "in order to", "note that".
- State limits plainly. If collect-ts is slower somewhere, say so and say when to use something else.
- American English, sentence case everywhere: headings, labels, buttons.
- No em dashes, no emoji, no exclamation marks, no rhetorical questions, no "not X, but Y" framing.
- Laravel is the reference. When behavior matches Laravel, say so once; when it differs, say how and why.

## Page shape

Every page reads as plain markdown on GitHub and upgrades on the site through `ct:` directives.

1. Frontmatter with `title` and a one-sentence `description` (used for link previews and search).
2. One `# Title`, then one summary paragraph: what the page gives you, in two sentences at most. The site sets it larger.
3. `##` sections whose headings say what you get or what is true ("Keys survive filtering"), not a topic label ("Keys").
4. Each section: one or two paragraphs, then the example that proves them.
5. End with what to read next: one `<!-- ct:cta -->` link, or a short list of two or three links.

Keep pages under about 300 lines. Split a page that runs longer.

## Code

- Examples are TypeScript (` ```ts `) and end with `// → result` on the last lines. The site makes them editable and runnable, and `bun run docs:examples` checks every result. Write the real result.
- A block that cannot run on its own (imports from other modules, config files, signatures) is ` ```ts static `.
- Use realistic data: users, orders, products, with names and numbers a reader can follow. Keep examples to ten lines or fewer.
- No comments inside code blocks except `// →` results and `// ^?` type queries. Explain in the prose.
- Every TypeScript block is compiled with TypeScript 7 when the site builds, and shows the type of every name on hover. A block that doesn't compile fails the build; `bun run docs:types` lists them all at once.
- Examples may use `users`, `orders` and `items` without declaring them, plus a few setup names such as `esbuild` and `_` for lodash. `.vitepress/plugins/types/fixtures.d.ts` declares them; read it before inventing new sample data.
- Mark a block ` ```ts types ` when the page is about its types. It must compile as written, or the build fails. Inside it:
  - `//    ^?` under a line prints the type of what the caret points at.
  - A line ending in `// [!code error]` must fail to compile; the site prints the compiler's error under it.
  - Lines above `// ---cut---` are compiled but not shown on the site. Use them for declarations the example needs, such as `declare const users: User[]`.
- Never write a type by hand in prose or a table when a `^?` can show it.
- Every fence has a language.
- Numbers about speed or size come from data, never typed by hand: `<BundleSizeInline />`, `<BenchmarkSpeedup />`, `<!-- ct:bench -->`, `<!-- ct:sizes -->`.

## Directives

An HTML comment before a block upgrades it on the site. On GitHub the block below it shows as is, so it must make sense on its own.

| Directive | Takes the next | Becomes |
| --- | --- | --- |
| `ct:hero` | h1, its paragraphs, an ordered list of ideas and a ` ```ts ` chain (setup above `// ---cut---`, then `collect(…)` and one call per line) | The home page opening, with the chain's types from the compiler |
| `ct:label Text` | h2 | A section label above it (home page) |
| `ct:cards` | two-column table: title, text; a link in the title links the card | A grid of cards |
| `ct:stats` | two-column table: value, what it counts | A row of numbers |
| `ct:rail [lazy] title="…" note="…"` | ordered list of `` `code` count `` | The chain as stops on a rail, with how many items reach each |
| `ct:compare` | two fences titled `ts [Native]` and `ts [collect-ts]` | The two side by side |
| `ct:method signature="…"` | h3 and everything up to the next method | A reference entry (generated pages only) |
| `ct:bench size=1M` | a table (a snapshot for GitHub) | The live benchmark table |
| `ct:sizes` | a table (a snapshot for GitHub) | The live bundle sizes |
| `ct:cta` | a paragraph with one link | The one link to follow |
| `ct:replace <markup>` | any block | That markup |
| `ct:hide` | any block | Nothing: for blocks only GitHub readers need |

Made-up numbers in a rail or a table get a note that says so.

## Words

| Use | Not |
| --- | --- |
| collection | Collection instance, wrapper |
| list, keyed collection | array mode, assoc mode |
| lazy collection | LazyCollection instance (in prose; `LazyCollection` in code) |
| method | function (for collection methods) |
| key, path | property selector |
| result | output, return value (in prose) |
