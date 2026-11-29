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
	inkTertiary: pair('#666e7e', '#7a8495'),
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

	// Materials: the control layer (header, menus, search) over the page, blurred where the browser can
	bar: pair('#f5f6f8c7', '#0f131ac7'),
	glass: pair('#ffffffc2', '#171c25c7'),
	scrim: pair('#14182133', '#05070a80'),
} as const satisfies Record<string, Pair>;

export type ColorToken = keyof typeof color;

/**
 * Display P3: on wide-gamut screens the accent, the complement and the tones
 * take the extra chroma P3 has, at the same lightness and hue. None of them is
 * a text colour, so contrast stays where it was.
 */
export const colorP3 = {
	accent: pair('oklch(52.2% 0.284 266.8)', 'oklch(69.8% 0.17 271.4)'),
	complement: pair('oklch(56.9% 0.13 182.4)', 'oklch(77.5% 0.16 183.7)'),
	positive: pair('oklch(53% 0.161 154.5)', 'oklch(75.3% 0.202 154.9)'),
	caution: pair('oklch(54.1% 0.156 53)', 'oklch(77.7% 0.165 62.2)'),
	negative: pair('oklch(54% 0.229 28.6)', 'oklch(73.4% 0.208 26.6)'),
} as const satisfies Partial<Record<ColorToken, Pair>>;

/**
 * Increase Contrast (`prefers-contrast: more`, Apple's accessibility setting
 * of that name): every text pair reaches 7:1, lines you can see, and solid
 * materials. Only the tokens that change are listed.
 */
export const colorMore = {
	inkMuted: pair('#4b5465', '#9da7b9'),
	inkTertiary: pair('#4b515f', '#9fa7b4'),
	line: pair('#8a8e94', '#5c636f'),
	lineStrong: pair('#6a717c', '#737e92'),
	accentInk: pair('#213ebf', '#a9b9ff'),
	complementInk: pair('#005a50', '#6fe0d2'),
	positiveInk: pair('#005c31', '#6fdc9d'),
	cautionInk: pair('#803e00', '#f5b97f'),
	negativeInk: pair('#941e17', '#ff9a91'),
	synKeyword: pair('#2342c3', '#a9b9ff'),
	synFunction: pair('#035870', '#7fd3e8'),
	synString: pair('#7d4100', '#f2c38b'),
	synNumber: pair('#813e02', '#f0a35b'),
	synType: pair('#5639b2', '#c4b1ff'),
	synComment: pair('#495262', '#939db0'),
	synPunct: pair('#485162', '#98a2b3'),
	synOutput: pair('#005e32', '#4acb82'),
	bar: pair('#f5f6f8', '#0f131a'),
	glass: pair('#ffffff', '#171c25'),
} as const satisfies Partial<Record<ColorToken, Pair>>;

/** A token's value in a mode, with the P3 and Increase Contrast sets applied when asked for. */
export function resolveColor(token: ColorToken, mode: Mode, { p3 = false, more = false } = {}): string {
	const set: Partial<Record<ColorToken, Pair>> =
		more && token in colorMore ? colorMore : p3 && token in colorP3 ? colorP3 : color;
	return (set[token] ?? color[token])[mode];
}

/**
 * Motion: springs, described the way SwiftUI describes them, by how long one
 * feels and how much it bounces. `plugins/tokens-css.ts` turns each into a CSS
 * `linear()` curve and the time it takes to settle (`--ct-ease-quick`,
 * `--ct-dur-quick`, and both at once as `--ct-motion-quick`).
 *
 * How often you see something decides which one it gets:
 *   quick   hover, press, color, a type on hover: answers at once
 *   smooth  menus, popovers and crossfades that open from something you did
 *   snappy  an indicator that slides to its new place, with a trace of bounce
 *   sheet   a sheet that covers the page
 * Exits use `quick`: they get out of the way faster than things arrive.
 */
export interface Spring {
	/** How long the spring feels, in seconds. It settles a little later. */
	duration: number;
	/** 0 for no bounce, up to 1. Anything you see often stays at 0. */
	bounce: number;
}

export const motion = {
	quick: { duration: 0.1, bounce: 0 },
	smooth: { duration: 0.2, bounce: 0 },
	snappy: { duration: 0.24, bounce: 0.15 },
	sheet: { duration: 0.32, bounce: 0 },
} as const satisfies Record<string, Spring>;

export type MotionToken = keyof typeof motion;

/** Where a spring released from 0 is at `t` seconds, heading for 1. Mass 1, as SwiftUI defines it. */
export function springAt({ duration, bounce }: Spring, t: number): number {
	const omega = (2 * Math.PI) / duration;
	const zeta = 1 - bounce;
	if (zeta >= 1) return 1 - (1 + omega * t) * Math.exp(-omega * t);
	const damped = omega * Math.sqrt(1 - zeta * zeta);
	return 1 - Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t));
}

/** Within this distance of the end, a spring has settled: under a tenth of a pixel on a 100px move. */
export const SETTLED = 0.001;

/** The time a spring takes to settle, in whole milliseconds. */
export function settleMs(spring: Spring): number {
	let last = 0;
	for (let ms = 0; ms <= spring.duration * 10_000; ms++) {
		if (Math.abs(1 - springAt(spring, ms / 1000)) >= SETTLED) last = ms;
	}
	return last + 1;
}

/** The points of a spring's curve over its settle time, simplified until no point is off by more than `tolerance`. */
export function springPoints(spring: Spring, tolerance = 0.002): [progress: number, value: number][] {
	const total = settleMs(spring) / 1000;
	const samples = 600;
	const dense: [number, number][] = Array.from({ length: samples + 1 }, (_, i) => {
		const p = i / samples;
		return [p, i === samples ? 1 : springAt(spring, p * total)];
	});
	// Ramer–Douglas–Peucker: keep the point furthest from the chord until every point is close enough.
	const keep = new Set([0, samples]);
	const split = (from: number, to: number) => {
		const [x1, y1] = dense[from];
		const [x2, y2] = dense[to];
		let worst = -1;
		let distance = 0;
		for (let i = from + 1; i < to; i++) {
			const [x, y] = dense[i];
			const off = Math.abs(y - (y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)));
			if (off > distance) {
				distance = off;
				worst = i;
			}
		}
		if (worst > 0 && distance > tolerance) {
			keep.add(worst);
			split(from, worst);
			split(worst, to);
		}
	};
	split(0, samples);
	return [...keep].sort((a, b) => a - b).map((i) => dense[i]);
}

/** A spring as a CSS `linear()` easing over its settle time. */
export function springEasing(spring: Spring): string {
	const points = springPoints(spring);
	const value = (n: number) => String(Math.round(n * 10_000) / 10_000);
	const stops = points.map(([p, v], i) =>
		i === 0 || i === points.length - 1 ? value(v) : `${value(v)} ${Math.round(p * 10_000) / 100}%`,
	);
	return `linear(${stops.join(', ')})`;
}

/** `surfaceRaised` → `--ct-surface-raised` */
export const cssVar = (token: ColorToken): string => `--ct-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Pairs that must reach WCAG AA (4.5:1) in both modes: text on the surface it sits on. */
export const contrastPairs: ReadonlyArray<readonly [text: ColorToken, on: ColorToken]> = [
	['ink', 'surface'],
	['ink', 'surfaceRaised'],
	['ink', 'code'],
	['inkMuted', 'surface'],
	['inkMuted', 'surfaceRaised'],
	['inkTertiary', 'surface'],
	['inkTertiary', 'surfaceRaised'],
	['inkTertiary', 'code'],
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
	['ink', 'glass'],
	['inkMuted', 'glass'],
	['ink', 'bar'],
	['inkMuted', 'bar'],
];

/** With Increase Contrast every text pair above reaches 7:1, and the lines reach these. */
export const contrastMorePairs: ReadonlyArray<readonly [text: ColorToken, on: ColorToken, min: number]> = [
	...contrastPairs.map(([text, on]) => [text, on, 7] as const),
	['lineStrong', 'surface', 4.5],
	['line', 'surface', 3],
];
