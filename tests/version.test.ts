import { describe, expect, it } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import { LARAVEL_COLLECTION_VERSION, VERSION } from '../src/index.ts';

describe('version constants', () => {
	it('match package.json', () => {
		expect(VERSION).toBe(pkg.version);
		expect(LARAVEL_COLLECTION_VERSION).toBe(pkg.laravelCollectionVersion);
	});
});
