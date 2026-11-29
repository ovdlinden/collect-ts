import type { Router } from 'vitepress';
import { nextTick, watch } from 'vue';

/**
 * Page changes as same-document view transitions that morph what the two
 * pages share.
 *
 * Going to another page is something you do tens of times a session, so it
 * has to feel instant:
 *
 * - The transition starts only once the next page's script has loaded
 *   (`onAfterPageLoad`), so the old page never freezes while it downloads.
 *   The swap itself is quick because page content is static HTML.
 * - The page crossfades quickly (`quick`). What both pages have morphs into
 *   place instead of fading: the page title, the group label above it and the
 *   filled stop on the sidebar's rail, which slides to the page you opened
 *   (`snappy`). The header, the sidebar and the contents hold still.
 * - The next and previous links under a page push it a little the way you
 *   went (`travel`).
 * - A click during the transition ends it and lands on the new page
 *   (`passClicksThrough`), so it never stands in your way.
 *
 * Reduce Motion keeps the crossfade and drops the movement. Browsers without
 * view transitions change pages instantly.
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

/** The page change playing now, if any. */
let active: ViewTransition | undefined;

/** Starts a view transition, with transition types where the browser has them. */
function start(update: () => Promise<void>, types: string[]): ViewTransition {
	const transition =
		types.length > 0 && typeof ViewTransition !== 'undefined' && 'types' in ViewTransition.prototype
			? document.startViewTransition({ update, types })
			: document.startViewTransition(update);
	active = transition;
	transition.finished.finally(() => {
		if (active === transition) active = undefined;
	});
	return transition;
}

/**
 * While a transition plays, the browser sends every click to the document
 * itself. A press then ends the transition at once, and the click that follows
 * goes to what is under the pointer on the new page, so a quick second click
 * is never lost.
 */
function passClicksThrough(): void {
	let skipped = false;
	addEventListener(
		'pointerdown',
		() => {
			if (!active) return;
			active.skipTransition();
			skipped = true;
		},
		{ capture: true },
	);
	addEventListener(
		'click',
		(event) => {
			if (!skipped) return;
			skipped = false;
			if (event.target !== document.documentElement) return;
			const under = document.elementFromPoint(event.clientX, event.clientY);
			if (!(under instanceof HTMLElement) || under === document.documentElement) return;
			event.stopImmediatePropagation();
			event.preventDefault();
			under.click();
		},
		{ capture: true },
	);
}

export function pageMotion(router: Router): void {
	if (typeof document === 'undefined') return;
	settleAnchors(router);
	if (!('startViewTransition' in document)) return;
	passClicksThrough();

	// The first page load is the router loading the page the browser already shows: nothing to transition.
	let first = true;
	let finish: (() => void) | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const done = () => {
		clearTimeout(timer);
		finish?.();
		finish = undefined;
	};

	// The next page's module has loaded; the router puts it in place as soon as this returns.
	const after = router.onAfterPageLoad;
	router.onAfterPageLoad = async (href) => {
		await after?.(href);
		if (first) {
			first = false;
			return;
		}
		// A direction set by a click that did not lead here (a link opened in a new tab) has gone stale.
		const types = direction && performance.now() - direction.at < 1000 ? [direction.to] : [];
		direction = undefined;
		if (new URL(href, location.href).pathname === router.route.path) return;

		done();
		// A title you have scrolled past would drop in from above: it fades in with the page instead.
		const header = document.querySelector<HTMLElement>('.ct-header')?.offsetHeight ?? 0;
		for (const el of document.querySelectorAll<HTMLElement>('.ct-prose > h1, .ct-prose > div > h1, [data-ct-group]')) {
			if (el.getBoundingClientRect().bottom <= header) el.style.viewTransitionName = 'none';
		}
		// Wait until the browser has the old page, then let the router change it.
		await new Promise<void>((captured) => {
			start(() => {
				captured();
				return new Promise<void>((resolve) => {
					finish = resolve;
					// A page that never renders must not hold the transition.
					timer = setTimeout(done, 500);
				});
			}, types).ready.catch(() => captured());
		});
	};

	// The new page is in the DOM once the route's render has flushed.
	watch(
		() => router.route.path,
		async () => {
			await nextTick();
			// The group label stays from page to page; it morphs again next time.
			for (const el of document.querySelectorAll<HTMLElement>('[data-ct-group]'))
				el.style.removeProperty('view-transition-name');
			done();
		},
		{ flush: 'post' },
	);
}

/**
 * Long pages leave off-screen sections unrendered (`content-visibility`), at
 * an estimated height. Jumping to a heading renders the sections around it at
 * their real height, which can move the heading after the jump. So after a
 * jump this aligns the heading again until it holds still, unless you scroll
 * first.
 */
function settleAnchors(router: Router): void {
	const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
	// A newer jump replaces the one being settled.
	let latest = 0;

	async function settle() {
		const run = ++latest;
		const id = decodeURIComponent(location.hash.slice(1));
		const target = id ? document.getElementById(id) : null;
		if (!target) return;
		let moved = false;
		const stop = () => (moved = true);
		const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
		for (const type of events) addEventListener(type, stop, { once: true, passive: true });
		try {
			// The sections around it render in the frame after they come into view, so it only counts
			// as settled once it has held still for a few frames.
			let still = 0;
			for (let i = 0; i < 20 && still < 3 && !moved; i++) {
				await frame();
				if (moved || run !== latest) break;
				// Where a jump puts it: the page's scroll padding (the header and a gap) plus the heading's own margin.
				const want =
					(Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) +
					(Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
				if (Math.abs(target.getBoundingClientRect().top - want) < 1) still++;
				else {
					still = 0;
					target.scrollIntoView({ block: 'start', behavior: 'instant' });
				}
			}
		} finally {
			for (const type of events) removeEventListener(type, stop);
		}
	}

	// Runs after links, back and forward, and the first load, each of which can jump to a heading.
	const afterRoute = router.onAfterRouteChange;
	router.onAfterRouteChange = async (href) => {
		await afterRoute?.(href);
		settle();
	};
	// Links within the page, such as the contents, change only the hash.
	addEventListener('hashchange', () => settle());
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
