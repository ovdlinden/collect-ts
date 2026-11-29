import type { Router } from 'vitepress';
import { nextTick, watch } from 'vue';

/**
 * Page changes as same-document view transitions.
 *
 * Going to another page is something you do tens of times a session, so the
 * change is quick and only crossfades the page. The one thing that moves is the
 * filled stop on the sidebar's rail: it slides from the page you left to the
 * page you opened, so you see where you went. Reduced motion, and browsers
 * without view transitions, change pages instantly.
 */
export function viewTransitions(router: Router): void {
	if (typeof document === 'undefined' || !('startViewTransition' in document)) return;

	let finish: (() => void) | undefined;
	const done = () => {
		finish?.();
		finish = undefined;
	};

	const before = router.onBeforePageLoad;
	router.onBeforePageLoad = async (href) => {
		if ((await before?.(href)) === false) return false;
		const path = new URL(href, location.href).pathname;
		if (path === router.route.path || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		done();
		// Wait until the browser has the old page, then let the router change it.
		await new Promise<void>((captured) => {
			document.startViewTransition(() => {
				captured();
				return new Promise<void>((resolve) => {
					finish = resolve;
					// A page that never arrives must not freeze this one.
					setTimeout(done, 1500);
				});
			});
		});
	};

	// The new page is in the DOM once the route's render has flushed; the router scrolls right after.
	watch(
		() => router.route.path,
		async () => {
			await nextTick();
			setTimeout(done);
		},
		{ flush: 'post' },
	);
}

/** Runs `change` as a quick crossfade, such as switching the color theme. */
export function crossfade(change: () => void): void {
	if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
		change();
		return;
	}
	document.documentElement.dataset.transition = 'theme';
	const transition = document.startViewTransition(async () => {
		change();
		await nextTick();
	});
	transition.finished.finally(() => delete document.documentElement.dataset.transition);
}
