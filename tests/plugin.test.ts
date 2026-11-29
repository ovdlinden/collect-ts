import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render } from '../scripts/generate-plugin-methods.ts';
import { shouldTransform, transform } from '../src/plugin/transform.ts';

describe('Plugin Transform', () => {
	it('knows every method module (run `bun run generate:plugin` when this fails)', () => {
		expect(readFileSync('src/plugin/methodModules.ts', 'utf-8')).toBe(render());
	});

	describe('shouldTransform', () => {
		it('includes JS/TS files', () => {
			expect(shouldTransform('app.js')).toBe(true);
			expect(shouldTransform('app.ts')).toBe(true);
			expect(shouldTransform('app.jsx')).toBe(true);
			expect(shouldTransform('app.tsx')).toBe(true);
		});

		it('excludes node_modules', () => {
			expect(shouldTransform('node_modules/foo/index.js')).toBe(false);
		});

		it('excludes non-JS files', () => {
			expect(shouldTransform('app.css')).toBe(false);
			expect(shouldTransform('app.json')).toBe(false);
		});
	});

	describe('transform', () => {
		it('returns null for files without collect-ts import', () => {
			const code = `
				import { something } from 'other-package';
				const x = something();
			`;
			expect(transform(code)).toBeNull();
		});

		it('returns null for files with collect import but no method calls', () => {
			const code = `
				import { collect } from 'collect-ts';
				const c = collect([1, 2, 3]);
				console.log(c.all());
			`;
			// all() is a terminal method always available, no need to import
			const result = transform(code);
			// If no known methods are used, might return null or transform
			// Let's check what happens
			expect(result).toBeNull();
		});

		it('transforms simple method chain', () => {
			const code = `
import { collect } from 'collect-ts';
const result = collect(users).filter(u => u.active).map(u => u.name).all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('filter');
			expect(result!.usedMethods).toContain('map');
			expect(result!.code).toContain("import { createCollection } from 'collect-ts/core'");
			expect(result!.code).toContain("import { filterMethod } from 'collect-ts/methods/filter'");
			expect(result!.code).toContain("import { mapMethod } from 'collect-ts/methods/map'");
			expect(result!.code).toContain('createCollection([');
			expect(result!.code).toContain('filterMethod');
			expect(result!.code).toContain('mapMethod');
		});

		it('imports each method by name from a shared module', () => {
			const code = `
import { collect } from 'collect-ts';
const a = collect(users).countBy('role').all();
const b = collect(users).sortByDesc('age').all();
			`;
			const result = transform(code);
			expect(result!.code).toContain("import { countByMethod } from 'collect-ts/methods/count'");
			expect(result!.code).toContain("import { sortByDescMethod } from 'collect-ts/methods/sortBy'");
		});

		it('transforms complex method chain', () => {
			const code = `
import { collect } from 'collect-ts';
const result = collect(users)
  .filter(u => u.active)
  .groupBy('role')
  .map(group => group.first())
  .all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('filter');
			expect(result!.usedMethods).toContain('groupBy');
			expect(result!.usedMethods).toContain('map');
			expect(result!.usedMethods).toContain('first');
		});

		it('leaves files alone when a collection outlives its chain', () => {
			const code = `
import { collect } from 'collect-ts';
const users = collect(rows).filter(u => u.active);
export const names = users.pluck('name');
			`;
			expect(transform(code)).toBeNull();
		});

		it('leaves files alone when a chain calls a method it cannot import', () => {
			const code = `
import { collect } from 'collect-ts';
const total = collect(rows).myMacro().sum();
			`;
			expect(transform(code)).toBeNull();
		});

		it('handles where methods', () => {
			const code = `
import { collect } from 'collect-ts';
collect(items).where('status', 'active').whereIn('role', ['admin', 'user']);
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('where');
			expect(result!.usedMethods).toContain('whereIn');
		});

		it('handles aggregation methods', () => {
			const code = `
import { collect } from 'collect-ts';
const total = collect(items).sum('price');
const average = collect(items).avg('rating');
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('sum');
			expect(result!.usedMethods).toContain('avg');
		});

		it('handles custom package name', () => {
			const code = `
import { collect } from '@my-org/collection';
collect(items).filter(x => x).map(x => x);
			`;
			const result = transform(code, { packageName: '@my-org/collection' });
			expect(result).not.toBeNull();
			expect(result!.code).toContain("import { createCollection } from '@my-org/collection/core'");
		});

		it('deduplicates shared modules', () => {
			const code = `
import { collect } from 'collect-ts';
collect(items).sortBy('name').sortByDesc('date');
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			// sortBy and sortByDesc share the same module
			expect(result!.code.match(/import.*from.*sortBy/g)?.length).toBe(1);
		});

		it('does not match methods on native arrays', () => {
			const code = `
import { collect } from 'collect-ts';
const arr = [1, 2, 3].filter(x => x > 1);
const result = collect(users).map(u => u.name).all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			// Should only have 'map', not 'filter' from the native array
			expect(result!.usedMethods).toContain('map');
			expect(result!.usedMethods).not.toContain('filter');
		});

		it('does not match methods in comments', () => {
			const code = `
import { collect } from 'collect-ts';
// Use .filter() to narrow down results
const result = collect(users).map(u => u.name).all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('map');
			expect(result!.usedMethods).not.toContain('filter');
		});

		it('does not match methods in strings', () => {
			const code = `
import { collect } from 'collect-ts';
const msg = "Use .filter() to narrow down";
const result = collect(users).map(u => u.name).all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('map');
			expect(result!.usedMethods).not.toContain('filter');
		});

		it('handles aliased imports', () => {
			const code = `
import { collect as c } from 'collect-ts';
c(users).filter(u => u.active).map(u => u.name);
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			expect(result!.usedMethods).toContain('filter');
			expect(result!.usedMethods).toContain('map');
		});

		it('handles method calls on other objects with same names', () => {
			const code = `
import { collect } from 'collect-ts';
import { someLib } from 'other-lib';
const a = someLib.filter(x => x);
const b = collect(users).map(u => u.name).all();
			`;
			const result = transform(code);
			expect(result).not.toBeNull();
			// Only 'map' from collect chain, not 'filter' from someLib
			expect(result!.usedMethods).toContain('map');
			expect(result!.usedMethods).not.toContain('filter');
		});
	});
});
