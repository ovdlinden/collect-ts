/** WCAG contrast between two colour tokens, as drawn: translucent fills are composed over the page. */
import { type ColorToken, color, type Mode } from './tokens.ts';

function rgb(hex: string, under?: [number, number, number]): [number, number, number] {
	const h = hex.replace('#', '');
	const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
	const a = h.length === 8 ? Number.parseInt(h.slice(6, 8), 16) / 255 : 1;
	if (a === 1 || !under) return [r, g, b];
	return [r, g, b].map((c, i) => Math.round(c * a + under[i] * (1 - a))) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
	const lin = (c: number) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(text: ColorToken, on: ColorToken, mode: Mode): number {
	const base = rgb(color.surface[mode]);
	const bg = rgb(color[on][mode], base);
	const fg = rgb(color[text][mode], bg);
	const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
	return (hi + 0.05) / (lo + 0.05);
}
