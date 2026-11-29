/**
 * The collect-ts design system's colour tokens, the single source for every
 * colour on the site. `plugins/tokens-css.ts` writes them as CSS variables
 * (`--ct-*`), `shiki.ts` builds the code themes from the syntax tokens, and the
 * design-system page lists them. Change a colour here and all three follow.
 *
 * Identity "Relay": cool neutrals with a slight blue bias. The accent marks
 * `Collection`, the complement marks `LazyCollection`. Tones carry meaning
 * about data (faster, slower, failed) and nothing else does.
 */

export type Mode = 'light' | 'dark';

type Pair = Readonly<Record<Mode, string>>;
const pair = (light: string, dark: string): Pair => ({ light, dark });

export const color = {
	// Surfaces
	surface: pair('#f5f6f8', '#0f131a'),
	surfaceRaised: pair('#ffffff', '#171c25'),
	surfaceSunken: pair('#eceef2', '#0b0e13'),
	code: pair('#f0f2f6', '#0b0e13'),

	// Ink and lines
	ink: pair('#141821', '#e9edf3'),
	inkMuted: pair('#586173', '#98a2b3'),
	inkTertiary: pair('#7d8698', '#6f7a8c'),
	line: pair('#dfe3ea', '#262c37'),
	lineStrong: pair('#b8bfcc', '#4a5466'),
	fill: pair('#1418210f', '#e9edf314'),
	fillStrong: pair('#1418211a', '#e9edf321'),

	// Brand: accent is Collection, complement is LazyCollection
	accent: pair('#2f54eb', '#7b95ff'),
	accentSoft: pair('#e6ebfe', '#1e2a55'),
	accentInk: pair('#2443c4', '#a9b9ff'),
	complement: pair('#0a8a7c', '#3ccfbe'),
	complementSoft: pair('#ddf3ef', '#0f3a36'),
	complementInk: pair('#076e63', '#6fe0d2'),

	// Tones: the only colours that say something about data
	positive: pair('#18804a', '#4acb82'),
	positiveSoft: pair('#e1f3e8', '#12321f'),
	positiveInk: pair('#136a3d', '#6fdc9d'),
	caution: pair('#a8550f', '#f0a35b'),
	cautionSoft: pair('#fbeee2', '#3a2614'),
	cautionInk: pair('#8c4609', '#f5b97f'),
	negative: pair('#c0362c', '#ff7b70'),
	negativeSoft: pair('#fbe6e4', '#3d1a18'),
	negativeInk: pair('#a12c23', '#ff9a91'),

	// Syntax, shared by static code blocks, the editor and printed output
	synKeyword: pair('#2443c4', '#a9b9ff'),
	synFunction: pair('#0a6e8a', '#7fd3e8'),
	synString: pair('#8a4b0b', '#f2c38b'),
	synNumber: pair('#a8550f', '#f0a35b'),
	synType: pair('#5b3fb8', '#c4b1ff'),
	synComment: pair('#5f6879', '#7a8496'),
	synPunct: pair('#586173', '#98a2b3'),
	synOutput: pair('#157443', '#4acb82'),
} as const satisfies Record<string, Pair>;

export type ColorToken = keyof typeof color;

/** `surfaceRaised` → `--ct-surface-raised` */
export const cssVar = (token: ColorToken): string => `--ct-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Pairs that must reach WCAG AA (4.5:1) in both modes: text on the surface it sits on. */
export const contrastPairs: ReadonlyArray<readonly [text: ColorToken, on: ColorToken]> = [
	['ink', 'surface'],
	['ink', 'surfaceRaised'],
	['ink', 'code'],
	['inkMuted', 'surface'],
	['inkMuted', 'surfaceRaised'],
	['accentInk', 'accentSoft'],
	['complementInk', 'complementSoft'],
	['positiveInk', 'positiveSoft'],
	['cautionInk', 'cautionSoft'],
	['negativeInk', 'negativeSoft'],
	['accentInk', 'surfaceRaised'],
	['synKeyword', 'code'],
	['synFunction', 'code'],
	['synString', 'code'],
	['synNumber', 'code'],
	['synType', 'code'],
	['synComment', 'code'],
	['synPunct', 'code'],
	['synOutput', 'code'],
];
