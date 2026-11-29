/**
 * Checks the design system's colour tokens: every text colour reaches WCAG AA
 * (4.5:1) on the surface it is used on, in light and dark mode.
 *
 *   bun docs/scripts/check-tokens.ts
 */
import { contrast } from '../.vitepress/theme/contrast.ts';
import { contrastPairs } from '../.vitepress/theme/tokens.ts';

if (import.meta.main) {
	let failed = 0;
	for (const mode of ['light', 'dark'] as const) {
		for (const [text, on] of contrastPairs) {
			const ratio = contrast(text, on, mode);
			if (ratio < 4.5) {
				failed++;
				console.error(`✗ ${mode}: ${text} on ${on} is ${ratio.toFixed(2)}:1, needs 4.5:1`);
			}
		}
	}
	if (failed) process.exit(1);
	console.log(`✓ ${contrastPairs.length * 2} colour pairs reach 4.5:1`);
}
