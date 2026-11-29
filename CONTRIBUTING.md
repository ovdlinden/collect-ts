# Contributing to collect-ts

Thank you for your interest in contributing to collect-ts! This guide will help you get started.

## Quick Start

```bash
# Clone the repository
git clone https://github.com/ovdlinden/collect-ts.git
cd collect-ts

# Install dependencies
bun install

# Run tests
bun run test

# Run linting
bun run lint

# Build the package
bun run build
```

## Development Workflow

### Branching

- Create feature branches from `main`
- Use descriptive branch names: `feat/add-new-method`, `fix/issue-123`

### Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/). This enables automatic changelog generation.

**Format:** `<type>(<scope>): <description>`

**Types:**
- `feat` - New features
- `fix` - Bug fixes
- `docs` - Documentation changes
- `test` - Adding or updating tests
- `refactor` - Code refactoring
- `perf` - Performance improvements
- `style` - Code style changes (formatting, etc.)
- `chore` - Maintenance tasks
- `ci` - CI/CD changes
- `build` - Build system changes

**Examples:**
```
feat(collection): add new partition method
fix(lazy): resolve memory leak in chunked iteration
docs: update installation instructions
test: add edge case tests for flatten
```

### Pull Requests

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Ensure tests pass: `bun run test`
5. Ensure linting passes: `bun run lint`
6. Push and create a PR against `main`

## Code Style

We use [Biome](https://biomejs.dev/) for linting and formatting.

- **Indentation:** Tabs
- **Quotes:** Single quotes
- **Semicolons:** Always
- **Line width:** 120 characters

Pre-commit hooks automatically format staged files. You can also run:

```bash
bun run lint          # Check for issues
bun run format        # Auto-fix formatting
```

## Testing

Tests are written with [Vitest](https://vitest.dev/).

```bash
bun run test          # Run all tests
bun run test:watch    # Watch mode
```

### Writing Tests

- Place tests in `tests/` directory
- Name test files `*.test.ts`
- Test edge cases and error conditions
- Aim for high coverage on new features

## Laravel Sync

collect-ts mirrors Laravel's Collection API. When adding or modifying methods:

1. **Check Laravel source:** Reference [Laravel's Collection.php](https://github.com/laravel/framework/blob/master/src/Illuminate/Support/Collection.php)
2. **Match signatures:** Keep method signatures consistent with Laravel
3. **Port tests:** Laravel's test cases are a great reference
4. **Document differences:** Note any TypeScript-specific adaptations

## Adding or changing a method

1. **Implementation:** one module per method family in `src/methods/`, exporting a `MethodDefinition` named `<name>Method`. Add it to `src/methods/index.ts`. A list re-indexes; an associative collection keeps its keys, like PHP arrays.
2. **Lazy behaviour:** wrap the `fn` in `lazy(...)` (streams item by item), `queue(...)`, `trait(...)` or `terminal(...)` from `#core/method.ts` when the default (chainable methods are queued, others materialise) is not right. Mark the call `/* @__PURE__ */`.
3. **Types and docs:** add the signature and its JSDoc to `CollectionMethods` in `src/core/api.ts`. That JSDoc is the method reference on the docs site, and every `// →` example in it is run by `bun run docs:examples`.
4. **Plugin:** run `bun run generate:plugin` so the bundler plugin knows which module provides the method.
5. **Tests:** cover lists and associative collections.

## Documentation

```bash
bun run docs:dev        # generate pages and data, start the dev server
bun run docs:build      # generate, lint, run every example, build
bun run docs:check      # compare the API with Laravel's documentation
```

The method pages in `docs/reference/` (all but `index.md`), the search index and the bundle sizes are generated from source and are not committed.

Pages follow the writing guide in `docs/.ai/writing.md`, which `bun run docs:lint` partly checks. `docs/README.md` explains how the site is put together.

## Project Structure

```
collect-ts/
├── src/
│   ├── index.ts            # Public entry: collect(), Collection, lazy collections
│   ├── core/               # CoreCollection, the public API types (api.ts),
│   │                       # createCollection(), lazy collections, dispatch tags
│   ├── methods/            # One module per method family
│   ├── fn/                 # Standalone functions over arrays (collect-ts/fn)
│   ├── plugin/             # Bundler plugin (collect-ts/plugin)
│   ├── helpers/            # collectState()
│   └── exceptions/         # Exception classes
├── tests/                  # Vitest suites
├── benchmarks/             # Vitest benchmarks
├── docs/                   # VitePress site
└── scripts/                # Docs generation, Laravel sync, benchmarks, sizes
```

Imports use explicit `.ts` extensions; imports across `src/` folders use the `#core`, `#methods`, `#exceptions` and `#helpers` aliases from `package.json`.

## Questions?

- Open an [issue](https://github.com/ovdlinden/collect-ts/issues) for bugs or feature requests
- Check existing issues before creating new ones

Thank you for contributing!
