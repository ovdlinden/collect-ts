/**
 * What the docs' code samples may use without declaring it, compiled with
 * every sample (probe.ts). Examples across the site share one small data
 * model: `users`, `orders` and `items` are always these.
 *
 * Keep it to names that read as obvious in an example. Anything a reader
 * needs to follow the example belongs in the example itself.
 */
import type { ProxiedCollection, ProxiedLazyCollection } from 'collect-ts';

declare global {
	interface User {
		id: number;
		name: string;
		email: string;
		role: 'admin' | 'user';
		age: number;
		active: boolean;
		address: { city: string };
	}

	interface Order {
		id: number;
		customer: string;
		country: string;
		status: 'pending' | 'paid' | 'refunded';
		total: number;
	}

	interface Item {
		active: boolean;
		value: number;
	}

	const users: User[];
	const orders: Order[];
	const items: Item[];

	/** Lodash, for the comparisons in coming-from/lodash. */
	const _: typeof import('lodash');

	/** Bundler and framework entry points, for the setup examples. */
	const esbuild: { build(options: { plugins?: unknown[]; [option: string]: unknown }): Promise<unknown> };
	function defineNuxtConfig<T>(config: T): T;
	const collectionPlugin: typeof import('collect-ts/plugin').vite;

	/** React hooks, for the component example in the patterns guide. */
	function useState<S>(initial: S): [S, (next: S | ((previous: S) => S)) => void];
	function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;

	/** Data sources the lazy guide streams from. */
	interface Invoice {
		id: number;
		total: number;
	}
	function pendingInvoices(): Generator<Invoice>;
	function submit(invoice: Invoice): void;
	function exportRows(): Generator<string[]>;
	function write(row: string[]): void;
	const lock: { extend(): void };
	function urls(): Generator<string>;
}

/** The macros the extending guide registers, declared the way it tells readers to. */
declare module 'collect-ts' {
	interface CollectionMacros<_T> {
		toUpper: () => ProxiedCollection<string>;
		multiply: (factor: number) => ProxiedCollection<number>;
	}
	interface LazyCollectionMacros<_T> {
		double: () => ProxiedLazyCollection<number>;
	}
}
