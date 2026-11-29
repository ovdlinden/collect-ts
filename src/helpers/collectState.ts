/**
 * State collection helper for converting plain objects to collections.
 */

import type { Collection } from '../core/api.js';
import { collect } from '../core/collect.js';

/**
 * Type mapping for collectState - arrays and objects become collections.
 */
export type CollectedState<T> = {
	[K in keyof T]: T[K] extends (infer U)[]
		? Collection<U>
		: T[K] extends Record<string, infer V>
			? Collection<V>
			: T[K];
};

/**
 * Convert state object properties to collections.
 *
 * Properties starting with underscore are left as-is.
 * Array properties become array collections.
 * Object properties become associative collections.
 * Primitive values are left unchanged.
 *
 * @example
 * const state = collectState({
 *   users: [{ id: 1 }, { id: 2 }],
 *   settings: { theme: 'dark' },
 *   _private: 'unchanged',
 * });
 * // state.users is Collection<{ id: number }>
 * // state.settings is Collection<string>
 * // state._private is 'unchanged'
 */
export function collectState<T extends Record<string, unknown>>(state: T): CollectedState<T> {
	const wrapped: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(state)) {
		if (key.startsWith('_')) {
			wrapped[key] = value;
		} else if (Array.isArray(value)) {
			wrapped[key] = collect(value);
		} else if (value !== null && typeof value === 'object') {
			wrapped[key] = collect(value as Record<string, unknown>);
		} else {
			wrapped[key] = value;
		}
	}

	return wrapped as CollectedState<T>;
}
