import type { Plugin } from 'vite';
import {
	type ColorToken,
	color,
	colorMore,
	colorP3,
	cssVar,
	type MotionToken,
	motion,
	settleMs,
	springEasing,
} from '../theme/tokens.ts';

const ID = 'virtual:ct-tokens.css';
const RESOLVED = `\0${ID}.css`;

type Pairs = Partial<Record<ColorToken, { light: string; dark: string }>>;

const declarations = (set: Pairs, mode: 'light' | 'dark') =>
	(Object.keys(set) as ColorToken[]).map((token) => `\t${cssVar(token)}: ${set[token]?.[mode]};`).join('\n');

const modes = (set: Pairs, indent = '') =>
	`${indent}:root {\n${declarations(set, 'light')}\n${indent}}\n${indent}.dark {\n${declarations(set, 'dark')}\n${indent}}`;

/**
 * The tokens as CSS variables. Colours: light on `:root`, dark on `.dark`,
 * then the vivid Display P3 accents on screens that show them, then the
 * Increase Contrast set, which wins over both. Motion: one easing and one
 * duration per spring.
 */
export function tokensCss(): string {
	const springs = (Object.keys(motion) as MotionToken[])
		.map((name) => {
			const ease = springEasing(motion[name]);
			const ms = `${settleMs(motion[name])}ms`;
			return `\t--ct-ease-${name}: ${ease};\n\t--ct-dur-${name}: ${ms};\n\t--ct-motion-${name}: ${ms} ${ease};`;
		})
		.join('\n');

	return [
		modes(color)
			.replace('.dark {', '.dark {\n\tcolor-scheme: dark;')
			.replace(':root {', ':root {\n\tcolor-scheme: light;'),
		`@media (color-gamut: p3) {\n${modes(colorP3)}\n}`,
		`@media (prefers-contrast: more) {\n${modes(colorMore)}\n}`,
		`:root {\n${springs}\n}`,
	].join('\n\n');
}

/** Serves `virtual:ct-tokens.css`, so `tokens.ts` stays the only place a colour or a curve is written. */
export function tokensCssPlugin(): Plugin {
	return {
		name: 'ct-tokens-css',
		resolveId(id) {
			if (id === ID) return RESOLVED;
		},
		load(id) {
			if (id === RESOLVED) return `${tokensCss()}\n`;
		},
		handleHotUpdate({ file, server }) {
			if (!file.endsWith('/theme/tokens.ts')) return;
			const mod = server.moduleGraph.getModuleById(RESOLVED);
			if (mod) server.moduleGraph.invalidateModule(mod);
		},
	};
}
