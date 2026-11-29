/**
 * The docs' motion tokens: each spring's CSS curve and duration match the
 * physics they claim. The spring is stepped through numerically here, so the
 * closed-form solution in tokens.ts is checked against something independent.
 */

import { describe, expect, it } from 'vitest';
import {
	motion,
	SETTLED,
	type Spring,
	settleMs,
	springAt,
	springEasing,
	springPoints,
} from '../../docs/.vitepress/theme/tokens.ts';

/** Mass 1, stiffness and damping from SwiftUI's duration and bounce, integrated in 10µs steps. */
function simulate({ duration, bounce }: Spring, until: number): (t: number) => number {
	const stiffness = ((2 * Math.PI) / duration) ** 2;
	const damping = (4 * Math.PI * (1 - bounce)) / duration;
	const dt = 1e-5;
	const trace: number[] = [];
	let x = 0;
	let v = 0;
	for (let t = 0; t <= until; t += dt) {
		trace.push(x);
		v += (stiffness * (1 - x) - damping * v) * dt;
		x += v * dt;
	}
	return (t) => trace[Math.min(trace.length - 1, Math.round(t / dt))];
}

/** The value a CSS `linear()` easing gives at progress `p`. */
function evaluate(easing: string, p: number): number {
	const stops = easing
		.slice('linear('.length, -1)
		.split(', ')
		.map((stop, i, all) => {
			const [value, at] = stop.split(' ');
			return [at ? Number.parseFloat(at) / 100 : i / (all.length - 1), Number(value)] as const;
		});
	for (let i = 1; i < stops.length; i++) {
		const [x1, y1] = stops[i - 1];
		const [x2, y2] = stops[i];
		if (p <= x2) return y1 + ((y2 - y1) * (p - x1)) / (x2 - x1);
	}
	return 1;
}

describe.each(Object.entries(motion))('the %s spring', (_, spring) => {
	const ms = settleMs(spring);
	const physics = simulate(spring, (ms / 1000) * 3);

	it('follows the physics of a damped spring', () => {
		for (let t = 0; t <= ms; t += 5) {
			expect(springAt(spring, t / 1000)).toBeCloseTo(physics(t / 1000), 3);
		}
	});

	it('has settled when its CSS duration ends, and stays settled', () => {
		for (let t = ms; t <= ms * 3; t += 1) {
			expect(Math.abs(1 - physics(t / 1000))).toBeLessThan(SETTLED * 1.5);
		}
		expect(Math.abs(1 - physics((ms - 10) / 1000))).toBeGreaterThan(SETTLED * 0.5);
	});

	it('becomes a CSS curve that stays within 0.2% of the spring', () => {
		const easing = springEasing(spring);
		expect(easing).toMatch(/^linear\(0, .+, 1\)$/);
		for (let p = 0; p <= 1; p += 0.0025) {
			expect(Math.abs(evaluate(easing, p) - springAt(spring, (p * ms) / 1000))).toBeLessThan(0.0025);
		}
	});

	it('keeps its curve short enough to read', () => {
		expect(springPoints(spring).length).toBeLessThan(30);
	});
});

describe('bounce', () => {
	it('stays off for the springs you see most', () => {
		expect(motion.quick.bounce).toBe(0);
		expect(motion.smooth.bounce).toBe(0);
	});

	it('overshoots the sliding indicator by less than 1%', () => {
		const peak = Math.max(...Array.from({ length: 1000 }, (_, i) => springAt(motion.snappy, i / 1000)));
		expect(peak).toBeGreaterThan(1);
		expect(peak).toBeLessThan(1.01);
	});
});
