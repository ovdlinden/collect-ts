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

Every text color reaches 4.5:1 contrast on the surface it sits on, in both themes. With Increase Contrast turned on in the system settings, every text color reaches 7:1, lines get darker and the materials turn solid. On Display P3 screens the accent, the complement and the tones use the wider gamut at the same lightness. `bun docs/scripts/check-tokens.ts` checks all of it, and the build runs it.

## Type

Bricolage Grotesque sets display text and headings, bold. It has an optical-size axis, so a large title gets the display cut and a small heading the text cut, the way SF Pro switches between Display and Text. Figtree sets everything you read. Geist Mono sets code, with ligatures off so `=>` stays two characters.

Headings are trimmed to their cap height and baseline, so the space around a heading is measured from its ink, whichever font draws it. Until the web fonts load, Arial and Courier New stand in at the same widths and line metrics, so nothing moves when the fonts arrive.

<!-- ct:replace <DsType /> -->

Display, heading, body, label and code styles, from Bricolage Grotesque, Figtree and Geist Mono.

## Space and corners

Space follows a 4px grid. Vertical rhythm is set only as the space above a block, by what comes before it: the closer two things belong together, the smaller the gap. Corners come in three sizes, picked by what a shape is: a chip, a code block or a panel. A shape inside another takes the outer radius minus the inset between them, so the two curves share a center.

Where the browser can draw them, corners are continuous: the curve eases into the straight edge, the way Apple draws its shapes. Circles and pills stay round.

On a touch screen every control answers a 44 point square, even when it is drawn smaller.

<!-- ct:replace <DsSpace /> -->

The spacing scale runs from 4px to 64px. Corners are 8px, 10px and 14px, and larger where they are continuous, to look the same size.

## Materials

The header, menus, search and the menu sheet float over the page on a translucent material that blurs what is behind it. The page itself never gets one. The header is clear at the top of a page and takes on its material as content scrolls under it. With Reduce Transparency or Increase Contrast turned on, every material is solid.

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
| Many times a visit | Hover, a type on hover, the contents marker | The quick spring, opacity and a few pixels at most |
| Every page change | Changing pages, switching the theme | A crossfade; the filled stop on the rail slides to the new page; next and previous push the page the way you went |
| Now and then | Menus, the menu sheet | The smooth or sheet spring, from the button that opened them |
| Once | The home page chain, the lazy rails | Up to about three seconds, once, when it comes into view, never looping |

Every curve is a spring, set the way SwiftUI sets one: how long it feels and how much it bounces. `docs/.vitepress/theme/tokens.ts` defines four, and the site turns each into a CSS `linear()` curve and the time it takes to settle. Only the sliding indicators bounce, and by less than one percent. Exits use the quick spring, so they are faster than entrances. Nothing animates layout.

<!-- ct:replace <DsMotion /> -->

The four springs: quick, smooth, snappy and sheet.

Reduce Motion keeps color and opacity changes and drops movement: pages crossfade without sliding, menus fade without growing, and the explanations show their final state.

Page changes and the theme switch are view transitions, menus are popovers in the top layer with anchor positioning, the header's title follows a scroll timeline, and entrances use `@starting-style`. Search and the menu open through command invokers, so they work before the page's scripts load. Browsers without these features get the same pages without the motion.
