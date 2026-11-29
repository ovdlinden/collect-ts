/**
 * WCAG contrast between two colour tokens, as drawn: translucent fills are
 * composed over the page. Reads `#rrggbb[aa]` and `oklch(L C H)`, so the P3
 * accents are measured as the screen shows them.
 */
import { type ColorToken, type Mode, resolveColor } from './tokens.ts';

type Linear = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** OKLCH to linear sRGB. Wide-gamut colours land outside 0 to 1, which luminance handles as is. */
function oklch(l: number, c: number, h: number): Linear {
	const a = c * Math.cos((h * Math.PI) / 180);
	const b = c * Math.sin((h * Math.PI) / 180);
	const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
		-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
		-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
	];
}

/** A colour as linear light, composed over `under` when it is translucent. */
function linear(value: string, under?: Linear): Linear {
	const lch = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
	if (lch) return oklch(Number(lch[1]) / 100, Number(lch[2]), Number(lch[3]));
	const h = value.replace('#', '');
	const rgb = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
	const alpha = h.length === 8 ? Number.parseInt(h.slice(6, 8), 16) / 255 : 1;
	if (alpha === 1 || !under) return rgb.map((c) => toLinear(c / 255)) as Linear;
	// Blending happens on the encoded values, the way browsers composite sRGB.
	return rgb.map((c, i) => toLinear((c / 255) * alpha + toGamma(under[i]) * (1 - alpha))) as Linear;
}

const luminance = ([r, g, b]: Linear) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function contrast(
	text: ColorToken,
	on: ColorToken,
	mode: Mode,
	options: { p3?: boolean; more?: boolean } = {},
): number {
	const page = linear(resolveColor('surface', mode, options));
	const bg = linear(resolveColor(on, mode, options), page);
	const fg = linear(resolveColor(text, mode, options), bg);
	const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
	return (hi + 0.05) / (lo + 0.05);
}
