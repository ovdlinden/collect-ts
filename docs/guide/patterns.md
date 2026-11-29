---
title: Patterns
description: Recipes for sorting, lookups, deduplication, list diffs, chart data and grouped views.
---

# Patterns

Recipes for the data work that shows up in most apps: sorting, lookups, removing duplicates, comparing lists and grouping for a view. Each one is a short chain you can edit and run.

## Sort by a key

`sortBy` takes a key and sorts ascending. Use `sortByDesc` for the other direction.

```ts
const users = [
  { name: 'Taylor', joined: '2024-01-15' },
  { name: 'Abigail', joined: '2024-02-20' },
  { name: 'James', joined: '2023-11-02' },
]

collect(users).sortBy('name').pluck('name').all()
// → ['Abigail', 'James', 'Taylor']
```

## Sort in your own order

When the order is not alphabetical, such as ticket priorities, map each item to a rank in a callback.

```ts
const rank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
const tickets = [
  { title: 'Fix typo', priority: 'low' },
  { title: 'Patch login', priority: 'critical' },
  { title: 'Add export', priority: 'medium' },
]

collect(tickets).sortBy(t => rank[t.priority]).pluck('title').all()
// → ['Patch login', 'Add export', 'Fix typo']
```

## Sort version numbers naturally

A plain sort puts `v10` before `v2`. Pass a comparator that compares the numbers inside the strings.

```ts
collect(['v2', 'v10', 'v1'])
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .all()
// → ['v1', 'v2', 'v10']
```

## Index a list by id for direct lookups

Searching an array for each lookup scans it every time. `keyBy` builds an object keyed by the field once, and every lookup after that is direct.

```ts
const users = [
  { id: 1, name: 'Taylor' },
  { id: 2, name: 'Abigail' },
]

const usersById = collect(users).keyBy('id').all()
usersById[2]
// → { id: 2, name: 'Abigail' }
```

## Remove duplicates by value, key or rule

`unique()` with no argument compares the values themselves.

```ts
collect(['php', 'ts', 'php', 'go']).unique().all()
// → ['php', 'ts', 'go']
```

Pass a key to keep the first item for each value of that field.

```ts
const signups = [
  { id: 1, email: 'taylor@example.com' },
  { id: 2, email: 'abigail@example.com' },
  { id: 3, email: 'taylor@example.com' },
]

collect(signups).unique('email').pluck('id').all()
// → [1, 2]
```

Pass a callback to compute what counts as the same. Here it keeps one user per email domain.

```ts
const users = [
  { name: 'Taylor', email: 'taylor@example.com' },
  { name: 'Abigail', email: 'abigail@example.com' },
  { name: 'James', email: 'james@test.com' },
]

collect(users).unique(u => u.email.split('@')[1]).pluck('name').all()
// → ['Taylor', 'James']
```

## Find what was added and removed

`diff` returns the items of the first list that are not in the second. Here it finds the ids that were removed.

```ts
const before = [1, 2, 3, 4]
const after = [2, 3, 5]

collect(before).diff(after).all()
// → [1, 4]
```

Swap the lists to find what was added: `collect(after).diff(before)` gives `[5]`. Together they tell you what to sync.

## Keep form rows in state

For dynamic rows such as invoice lines, keep a plain array in state and use collections to derive the next state and the totals. This React hook removes rows with `reject` and sums them with `sum`.

```ts static
interface LineItem {
  id: string
  description: string
  quantity: number
  price: number
}

function useLineItems(initial: LineItem[] = []) {
  const [lines, setLines] = useState(initial)

  const add = () =>
    setLines(prev => [...prev, { id: crypto.randomUUID(), description: '', quantity: 1, price: 0 }])

  const remove = (id: string) =>
    setLines(prev => collect(prev).reject(line => line.id === id).all())

  const totals = useMemo(() => ({
    subtotal: collect(lines).sum(line => line.quantity * line.price),
    count: lines.length,
  }), [lines])

  return { lines, add, remove, totals }
}
```

## Reshape data for a chart

Chart libraries want their own field names. `map` renames them.

```ts
const sales = [
  { category: 'Electronics', total: 1500 },
  { category: 'Clothing', total: 800 },
]

collect(sales).map(s => ({ name: s.category, value: s.total })).all()
// → [{ name: 'Electronics', value: 1500 }, { name: 'Clothing', value: 800 }]
```

For a share of the total, sum first, then add the percentage to each item. Guard against a total of zero.

```ts
const sales = [
  { category: 'Electronics', value: 60 },
  { category: 'Clothing', value: 30 },
  { category: 'Books', value: 10 },
]

const total = collect(sales).sum('value')
collect(sales).map(s => ({ ...s, percent: total > 0 ? (s.value / total) * 100 : 0 })).pluck('percent').all()
// → [60, 30, 10]
```

## Group contacts into alphabetical sections

For a scrollable contact list, sort, group by the first letter, then turn each group into a section. `values()` drops the letter keys so you get a list back.

```ts
const contacts = [{ name: 'Bob' }, { name: 'Anna' }, { name: 'Alice' }]

collect(contacts)
  .sortBy('name')
  .groupBy(c => c.name[0].toUpperCase())
  .map((items, letter) => ({ letter, names: items.pluck('name').all() }))
  .values()
  .all()
// → [{ letter: 'A', names: ['Alice', 'Anna'] }, { letter: 'B', names: ['Bob'] }]
```

## Group tasks into board columns

The same shape builds the columns of a kanban board. Each group is a collection, so you can sort and count it inside `map`.

```ts
const tasks = [
  { title: 'Test', status: 'todo', position: 2 },
  { title: 'Design', status: 'todo', position: 1 },
  { title: 'Build', status: 'doing', position: 1 },
]

collect(tasks)
  .groupBy('status')
  .map((items, status) => ({ status, titles: items.sortBy('position').pluck('title').all(), count: items.count() }))
  .values()
  .all()
// → [{ status: 'todo', titles: ['Design', 'Test'], count: 2 }, { status: 'doing', titles: ['Build'], count: 1 }]
```

## Handle an empty collection

`first()` returns `undefined` when there is nothing to return. Add a default with `??`.

```ts
collect([]).first() ?? 'No users yet'
// → 'No users yet'
```

When an empty result is a bug, use `firstOrFail()`. It returns the first item, or throws an `ItemNotFoundException` when there is none.

```ts
collect([{ name: 'Taylor' }]).firstOrFail()
// → { name: 'Taylor' }
```

Next steps:

- [Lazy collections](/guide/lazy) process large data one item at a time.
- [Performance](/guide/performance) shows when collect-ts beats native array methods and when it does not.
- The [reference](/reference/) has every method with runnable examples.
