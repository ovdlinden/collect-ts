import type { BenchCompareOptions } from 'vitest';
import { collectGarbage } from './setup.ts';

/**
 * Shared benchmark configuration for stable, reproducible results.
 *
 * These settings increase warmup and sample time to reduce variance
 * from JIT compilation and GC interference. Pass it as the trailing
 * argument of `bench.compare()` or to `bench().run()`.
 *
 * `setup` runs once per task and phase (warmup, run), so every benchmark
 * starts from a freshly collected heap instead of inheriting the garbage
 * of the task before it.
 */
export const STABLE_BENCH: BenchCompareOptions = {
	warmupTime: 1000,
	warmupIterations: 100,
	time: 3000,
	iterations: 100,
	setup: collectGarbage,
};
