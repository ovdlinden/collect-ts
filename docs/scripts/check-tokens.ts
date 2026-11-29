/**
 * Checks the design system's colour tokens: every text colour reaches WCAG AA
 * (4.5:1) on the surface it is used on, in light and dark mode, on sRGB and
 * Display P3 screens. With Increase Contrast every pair reaches 7:1.
 *
 *   bun docs/scripts/check-tokens.ts
 */
import { contrast } from '../.vitepress/theme/contrast.ts';
import { contrastMorePairs, contrastPairs } from '../.vitepress/theme/tokens.ts';

if (import.meta.main) {
	let failed = 0;
	let checked = 0;
	for (const mode of ['light', 'dark'] as const) {
		for (const p3 of [false, true]) {
			const screen = p3 ? 'P3' : 'sRGB';
			for (const [text, on] of contrastPairs) {
				checked++;
				const ratio = contrast(text, on, mode, { p3 });
				if (ratio < 4.5) {
					failed++;
					console.error(`✗ ${mode}, ${screen}: ${text} on ${on} is ${ratio.toFixed(2)}:1, needs 4.5:1`);
				}
			}
			for (const [text, on, min] of contrastMorePairs) {
				checked++;
				const ratio = contrast(text, on, mode, { p3, more: true });
				if (ratio < min) {
					failed++;
					console.error(
						`✗ ${mode}, ${screen}, increased contrast: ${text} on ${on} is ${ratio.toFixed(2)}:1, needs ${min}:1`,
					);
				}
			}
		}
	}
	if (failed) process.exit(1);
	console.log(`✓ ${checked} colour pairs reach their contrast, with and without Increase Contrast`);
}
