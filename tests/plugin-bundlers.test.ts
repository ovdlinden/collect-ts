import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPlugin, webpack } from '../src/plugin/index.ts';

describe('bundler plugins', () => {
	it('points webpack at a loader file that exists', () => {
		const rules: unknown[] = [];
		webpack({ packageName: 'collect-ts' }).apply({ options: { module: { rules } } });
		const rule = rules[0] as { use: { loader: string; options: unknown }[] };
		expect(existsSync(rule.use[0].loader.replace(/\.js$/, '.ts'))).toBe(true);
		expect(rule.use[0].options).toEqual({ packageName: 'collect-ts', sourcemap: undefined });
	});

	it('honours include and exclude', () => {
		const plugin = createPlugin({ include: /src\//, exclude: ['legacy'] });
		expect(plugin.transformInclude('/app/src/a.ts')).toBe(true);
		expect(plugin.transformInclude('/app/lib/a.ts')).toBe(false);
		expect(plugin.transformInclude('/app/src/legacy/a.ts')).toBe(false);
	});
});
