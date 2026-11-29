---
layout: page
title: Design system
description: The colors, type, spacing and components the collect-ts docs are built from, and the rules for using them.
---

# Design system

The docs are drawn from one set of tokens and a small set of components. This page shows both, live, so a change to either shows up here first.

## The idea: a chain on a rail

A collection call is a chain of steps, and each step passes fewer or different items to the next. The design draws that chain as stops on a rail: the sidebar, the section labels and the rail diagrams all use it. The filled stop is where you are, or the result.

<!-- ct:rail title="sums every paid order" note="Example counts." -->

1. `collect(orders)` 1,200
2. `.where('status', 'paid')` 840
3. `.sum('total')` 1

## Colors

Every color is a token in `docs/.vitepress/theme/tokens.ts`. The site turns them into CSS variables, the code themes and this page. Two rules hold everywhere:

- The accent marks an eager `Collection` and the complement a `LazyCollection`. Neither says anything about data.
- Only tones say something about data: positive is faster or passing, caution is slower, negative is failing.

<!-- ct:replace <DsColors /> -->

The color list lives in `docs/.vitepress/theme/tokens.ts`.

Every text color reaches 4.5:1 contrast on the surface it sits on, in both themes. `bun docs/scripts/check-tokens.ts` checks it, and the build runs it.

## Type

Bricolage Grotesque sets display text and headings, tight and bold. Figtree sets everything you read. Geist Mono sets code, with ligatures off so `=>` stays two characters.

<!-- ct:replace <DsType /> -->

Display, heading, body, label and code styles, from Bricolage Grotesque, Figtree and Geist Mono.

## Space and corners

Space follows a 4px grid. Vertical rhythm is set only as the space above a block, by what comes before it: the closer two things belong together, the smaller the gap. Corners come in three sizes, picked by what a shape is: a chip, a code block or a panel.

<!-- ct:replace <DsSpace /> -->

The spacing scale runs from 4px to 64px. Corners are 8px, 10px and 14px.

## Components

Markdown reaches the components through `ct:` directives, so every page still reads as plain markdown on GitHub. [The writing guide](https://github.com/ovdlinden/collect-ts/blob/main/docs/.ai/writing.md) lists them all.

<!-- ct:replace <DsComponents /> -->

The rail, tone chips, stats, cards, the install tabs and the call to action.

## Code

Static blocks and the editor share one theme, built from the syntax tokens, so code looks the same before and after you click into it. A block that ends in `// →` is live: click it to edit, and the result below it follows.

```ts
collect([3, 1, 2]).sort().all()
// → [1, 2, 3]
```

## Motion

Motion is gated by how often you see it. What you do constantly does not wait for an animation; what you see once may take a few seconds to explain something.

| How often | Example | Motion |
| --- | --- | --- |
| Constantly | Search, keyboard shortcuts | None |
| Many times a visit | Hover, a type on hover, the contents marker | 120 to 180 milliseconds, opacity and a 2px shift at most |
| Every page change | Changing pages, switching the theme | A crossfade of 90 to 220 milliseconds; the filled stop on the rail slides to the new page |
| Once | The home page chain, the lazy rails | Up to about three seconds, once, when it comes into view, never looping |

One ease-out curve, `--ease-out`, for everything. Exits are faster than entrances. Nothing animates layout. Reduced motion keeps color and opacity changes and drops movement; the explanations show their final state.

Page changes and the theme switch are view transitions, popups sit in the top layer with anchor positioning, and entrances use `@starting-style`. Browsers without them get the same pages without the motion.
