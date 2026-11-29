import type { Router } from 'vitepress';
import { nextTick, watch } from 'vue';

/**
 * Motion for page changes, played on the new page once it is in place.
 *
 * Going to another page is something you do tens of times a session, so the
 * page swaps at once: nothing waits, nothing freezes, and the old and new text
 * never overlap. What the two pages share then moves, with the Web Animations
 * API on `opacity` and `translate` only, so it runs on the compositor and
 * never blocks a click or a scroll:
 *
 * - the filled stop on the sidebar's rail slides from the page you left to the
 *   page you opened (`snappy`);
 * - the new title, and the group label above it when the group changes, rise
 *   into place (`smooth`);
 * - the next and previous links under a page push it in a little the way you
 *   went (`travel`).
 *
 * Reduce Motion keeps the fades and drops the movement.
 *
 * View transitions are not used for this: on a long page the browser takes a
 * few frames to capture the new state, and the old title stood frozen over the
 * new page until it had.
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

/** A spring from the motion tokens, as the custom properties `plugins/tokens-css.ts` writes. */
function spring(name: 'smooth' | 'snappy'): KeyframeAnimationOptions {
	const style = getComputedStyle(document.documentElement);
	const duration = Number.parseFloat(style.getPropertyValue(`--ct-dur-${name}`)) * 1000;
	const easing = style.getPropertyValue(`--ct-ease-${name}`).trim();
	return { duration: Number.isFinite(duration) ? duration : 0, easing: easing || 'ease-out' };
}

/** The filled stop of the sidebar you can see; the menu sheet's copy is hidden while it is closed. */
const currentStop = () =>
	Array.from(document.querySelectorAll<HTMLElement>('.ct-rail-stop[aria-current="page"] .ct-rail-dot')).find((el) =>
		el.checkVisibility(),
	);

const groupText = () => document.querySelector('[data-ct-group]')?.textContent?.trim() ?? '';

export function pageMotion(router: Router): void {
	if (typeof document === 'undefined') return;
	settleAnchors(router);
	if (!('animate' in Element.prototype)) return;

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	// What the old page looked like, read just before the next one loads.
	let before: { stop?: DOMRect; group: string } | undefined;
	// The first page load is the router loading the page the browser already shows: nothing to animate.
	let first = true;

	const previous = router.onBeforePageLoad;
	router.onBeforePageLoad = async (href) => {
		if ((await previous?.(href)) === false) return false;
		if (first) {
			first = false;
			return;
		}
		before = { stop: currentStop()?.getBoundingClientRect(), group: groupText() };
	};

	// The new page is in the DOM once the route's render has flushed; this runs before it is painted.
	watch(
		() => router.route.path,
		async () => {
			const old = before;
			before = undefined;
			if (!old) return;
			await nextTick();
			// A direction set by a click that did not lead here (a link opened in a new tab) has gone stale.
			const to = direction && performance.now() - direction.at < 1000 ? direction.to : undefined;
			direction = undefined;
			const still = reduced.matches;

			const rise = still ? { opacity: [0, 1] } : { opacity: [0, 1], translate: ['0 0.375rem', '0 0'] };
			const title = document.querySelector<HTMLElement>('.ct-prose > h1, .ct-prose > div > h1');
			title?.animate(rise, spring('smooth'));
			const group = document.querySelector<HTMLElement>('[data-ct-group]');
			if (group && groupText() !== old.group) group.animate(rise, spring('smooth'));

			if (to && !still) {
				const column = document.querySelector<HTMLElement>('.ct-page-column');
				column?.animate({ translate: [to === 'forward' ? '1rem 0' : '-1rem 0', '0 0'] }, spring('smooth'));
			}

			const stop = currentStop();
			if (still || !old.stop || !stop) return;
			const dy = old.stop.top - stop.getBoundingClientRect().top;
			if (Math.abs(dy) >= 1) stop.animate({ translate: [`0 ${dy}px`, '0 0'] }, spring('snappy'));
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
