import { useRoute } from 'vitepress';
import { type InjectionKey, inject, nextTick, onBeforeUnmount, onMounted, provide, type Ref, ref, watch } from 'vue';

/**
 * The page's h2 and h3 headings and the one you are reading, shared by the
 * contents beside the page and the title in the header. One scroll listener
 * serves both; Layout.vue provides it, the others inject it.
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

export function provideHeadings(): Headings {
	const route = useRoute();
	const state: Headings = { entries: ref([]), active: ref(''), title: ref(''), collapsed: ref(false) };
	let title: HTMLElement | null = null;

	function collect() {
		title = document.querySelector<HTMLElement>('.ct-prose > h1, .ct-prose > div > h1');
		state.title.value = title ? textOf(title) : '';
		state.entries.value = Array.from(document.querySelectorAll<HTMLElement>('.ct-prose :is(h2, h3)[id]'), (h) => {
			const text = textOf(h);
			return { id: h.id, text, level: h.tagName === 'H2' ? 2 : 3, code: text.endsWith('()') };
		});
		update();
	}

	let frame = 0;
	function update() {
		frame = 0;
		const header = document.querySelector('.ct-header')?.getBoundingClientRect().bottom ?? 0;
		// The heading you are reading is the last one above a line a quarter down the screen.
		const line = window.innerHeight * 0.25;
		let current = '';
		for (const { id } of state.entries.value) {
			const el = document.getElementById(id);
			if (el && el.getBoundingClientRect().top <= line) current = id;
		}
		// At the very bottom, the last heading is the one being read
		if (current && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
			current = state.entries.value.at(-1)?.id ?? current;
		}
		state.active.value = current;
		state.collapsed.value = title ? title.getBoundingClientRect().bottom <= header : false;
	}
	const onScroll = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};

	onMounted(() => {
		collect();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll, { passive: true });
	});
	watch(
		() => route.path,
		async () => {
			await nextTick();
			collect();
		},
		{ flush: 'post' },
	);
	onBeforeUnmount(() => {
		removeEventListener('scroll', onScroll);
		removeEventListener('resize', onScroll);
		if (frame) cancelAnimationFrame(frame);
	});

	provide(KEY, state);
	return state;
}

export function useHeadings(): Headings {
	const state = inject(KEY);
	if (!state) throw new Error('useHeadings() needs provideHeadings() in the layout');
	return state;
}
