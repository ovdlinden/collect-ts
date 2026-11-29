import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { beforeEach } from 'vitest';

/**
 * Resolve a callable `gc()` inside the Vitest worker.
 *
 * `bun run bench` starts Vitest with `--expose-gc`, but Vitest 5 runs benchmark
 * files in a forked worker that does not inherit that flag. Turning the flag on
 * at runtime and reading `gc` from a fresh context gives the same function.
 */
function resolveGc(): (() => void) | undefined {
	if (typeof globalThis.gc === 'function') return globalThis.gc;
	try {
		setFlagsFromString('--expose-gc');
		const gc: unknown = runInNewContext('gc');
		return typeof gc === 'function' ? (gc as () => void) : undefined;
	} catch {
		return undefined;
	}
}

const gc = resolveGc();

/** Force a full garbage collection, when the runtime allows it. */
export function collectGarbage(): void {
	gc?.();
}

// Vitest 5 has no benchmark-only `setupFiles`, so bench-options.ts imports this
// module; every bench file imports bench-options.ts, which registers the hook.
beforeEach(collectGarbage);
