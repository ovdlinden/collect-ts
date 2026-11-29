import type { Router } from 'vitepress';
import { nextTick, watch } from 'vue';

/**
 * Page changes as same-document view transitions.
 *
 * Going to another page is something you do tens of times a session, so the
 * change is quick and only crossfades the page. The one thing that moves is the
 * filled stop on the sidebar's rail: it slides from the page you left to the
 * page you opened, so you see where you went. The next and previous links under
 * a page push it a little the way you went (`travel`). Reduce Motion keeps the
 * crossfade and drops the movement (styles/tailwind.css); browsers without view
 * transitions change pages instantly.
 */

export type Direction = 'forward' | 'back';

let direction: { to: Direction; at: number } | undefined;

/**
 * The next page change moves the page the way you went. The next and previous
 * links call it on pointerdown and Enter: the router takes over a link in the
 * click's capture phase, before any click handler on the link runs.
 */
export function travel(to: Direction): void {
	direction = { to, at: performance.now() };
}

/** Starts a view transition, with transition types where the browser has them. */
function start(update: () => Promise<void> | void, types: string[]): ViewTransition {
	if (types.length > 0 && typeof ViewTransition !== 'undefined' && 'types' in ViewTransition.prototype) {
		return document.startViewTransition({ update, types });
	}
	return document.startViewTransition(update);
}

export function viewTransitions(router: Router): void {
	if (typeof document === 'undefined' || !('startViewTransition' in document)) return;

	// The first page load is the router loading the page the browser already shows: nothing to transition.
	let first = true;
	let finish: (() => void) | undefined;
	const done = () => {
		finish?.();
		finish = undefined;
	};

	const before = router.onBeforePageLoad;
	router.onBeforePageLoad = async (href) => {
		if ((await before?.(href)) === false) return false;
		if (first) {
			first = false;
			return;
		}
		// A direction set by a click that did not lead here (a link opened in a new tab) has gone stale.
		const types = direction && performance.now() - direction.at < 1000 ? [direction.to] : [];
		direction = undefined;
		const path = new URL(href, location.href).pathname;
		if (path === router.route.path) return;

		done();
		// Wait until the browser has the old page, then let the router change it.
		await new Promise<void>((captured) => {
			start(() => {
				captured();
				return new Promise<void>((resolve) => {
					finish = resolve;
					// A page that never arrives must not freeze this one.
					setTimeout(done, 1500);
				});
			}, types).ready.catch(() => {});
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
	if (!('startViewTransition' in document)) {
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
