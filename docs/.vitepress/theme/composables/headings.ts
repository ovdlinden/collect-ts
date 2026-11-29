import { useRoute } from 'vitepress';
import { type InjectionKey, inject, nextTick, onBeforeUnmount, onMounted, provide, type Ref, ref, watch } from 'vue';

/**
 * The page's h2 and h3 headings and the one you are reading, shared by the
 * contents beside the page and the title in the header. Layout.vue provides
 * it, the others inject it.
 */
export interface Heading {
	id: string;
	text: string;
	level: 2 | 3;
	/** A method name such as `filter()`, set in the code face */
	code: boolean;
}

export interface Headings {
	entries: Ref<Heading[]>;
	/** The id of the heading you are reading, or '' above the first one */
	active: Ref<string>;
	/** The page's title, from its h1 */
	title: Ref<string>;
	/** Whether the page's title has scrolled under the header */
	collapsed: Ref<boolean>;
}

const KEY: InjectionKey<Headings> = Symbol('ct-headings');

/** The heading's own text, without its permalink or any badge after it. */
function textOf(h: HTMLElement): string {
	return Array.from(h.childNodes)
		.filter(
			(n) =>
				!(n instanceof HTMLElement && (n.classList.contains('header-anchor') || n.dataset.tocIgnore !== undefined)),
		)
		.map((n) => n.textContent ?? '')
		.join('')
		.trim();
}

/** Far enough to reach the top of any page: the observed area runs from there down to the reading line. */
const ABOVE = 1e6;

export function provideHeadings(): Headings {
	const route = useRoute();
	const state: Headings = { entries: ref([]), active: ref(''), title: ref(''), collapsed: ref(false) };

	/*
	 * Intersection observers, not a scroll listener: the browser reports when a
	 * heading crosses the line, from its own layout, so scrolling never measures
	 * anything and the headings of sections skipped by `content-visibility` stay
	 * skipped.
	 *
	 * - `reading`: the heading you are reading is the last one above a line a
	 *   quarter down the screen. The observed area runs from far above the page
	 *   down to that line, so a heading is in it exactly when it is above the line,
	 *   however far a jump takes it.
	 * - `under`: whether the title has gone under the header.
	 * - `end`: at the very bottom, the last heading is the one being read.
	 */
	const above = new Set<string>();
	let atEnd = false;
	let reading: IntersectionObserver | undefined;
	let under: IntersectionObserver | undefined;
	let end: IntersectionObserver | undefined;

	function pick() {
		const ids = state.entries.value;
		let current = '';
		for (const { id } of ids) if (above.has(id)) current = id;
		if (current && atEnd) current = ids.at(-1)?.id ?? current;
		state.active.value = current;
	}

	function disconnect() {
		reading?.disconnect();
		under?.disconnect();
		end?.disconnect();
		above.clear();
		atEnd = false;
	}

	function collect() {
		disconnect();
		const title = document.querySelector<HTMLElement>('.ct-prose > h1, .ct-prose > div > h1');
		state.title.value = title ? textOf(title) : '';
		const headings = Array.from(document.querySelectorAll<HTMLElement>('.ct-prose :is(h2, h3)[id]'));
		state.entries.value = headings.map((h) => {
			const text = textOf(h);
			return { id: h.id, text, level: h.tagName === 'H2' ? 2 : 3, code: text.endsWith('()') };
		});
		state.active.value = '';
		state.collapsed.value = false;

		// A method's heading is watched through its section: off screen, the section
		// skips rendering its contents (`content-visibility`), the heading with them.
		const targets = new Map<Element, string>(headings.map((h) => [h.closest('.ct-method') ?? h, h.id]));
		reading = new IntersectionObserver(
			(changes) => {
				for (const change of changes) {
					const id = targets.get(change.target) ?? '';
					if (change.isIntersecting) above.add(id);
					else above.delete(id);
				}
				pick();
			},
			{ rootMargin: `${ABOVE}px 0px -75% 0px` },
		);
		for (const target of targets.keys()) reading.observe(target);

		if (title) {
			const header = document.querySelector<HTMLElement>('.ct-header')?.offsetHeight ?? 0;
			under = new IntersectionObserver(
				([change]) => {
					const top = change.rootBounds?.top ?? header;
					state.collapsed.value = !change.isIntersecting && change.boundingClientRect.bottom <= top;
				},
				{ rootMargin: `-${header}px 0px 0px 0px` },
			);
			under.observe(title);
		}

		const footer = document.querySelector('.ct-shell > footer');
		if (footer) {
			end = new IntersectionObserver(
				([change]) => {
					atEnd = change.intersectionRatio >= 0.99;
					pick();
				},
				{ threshold: [0, 0.99] },
			);
			end.observe(footer);
		}
	}

	onMounted(collect);
	watch(
		() => route.path,
		async () => {
			await nextTick();
			collect();
		},
		{ flush: 'post' },
	);
	onBeforeUnmount(disconnect);

	provide(KEY, state);
	return state;
}

export function useHeadings(): Headings {
	const state = inject(KEY);
	if (!state) throw new Error('useHeadings() needs provideHeadings() in the layout');
	return state;
}
