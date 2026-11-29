<script setup lang="ts">
import { useRoute } from 'vitepress';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

// The page's h2 and h3 headings, read from the rendered page, with the one
// you are reading marked. Hidden when a page has fewer than three.
interface Entry {
	id: string;
	text: string;
	level: 2 | 3;
}

const route = useRoute();
const entries = ref<Entry[]>([]);
const active = ref('');
const list = ref<HTMLOListElement>();
// The marker beside the heading you are reading: one bar that slides from heading to heading.
const marker = ref<{ y: number; h: number } | null>(null);
const placed = ref(false);

function place() {
	const link = list.value?.querySelector<HTMLElement>('[aria-current="location"]');
	if (!link) return;
	marker.value = { y: link.offsetTop, h: link.offsetHeight };
	// The first placement jumps; later ones slide.
	if (!placed.value) requestAnimationFrame(() => (placed.value = true));
}

function collect() {
	const headings = document.querySelectorAll<HTMLHeadingElement>('.ct-prose :is(h2, h3)[id]');
	entries.value = Array.from(headings, (h) => ({
		id: h.id,
		// The heading's own text, without its permalink or any badge after it
		text: Array.from(h.childNodes)
			.filter((n) => !(n instanceof HTMLElement && (n.classList.contains('header-anchor') || n.dataset.tocIgnore !== undefined)))
			.map((n) => n.textContent ?? '')
			.join('')
			.trim(),
		level: h.tagName === 'H2' ? 2 : 3,
	}));
	update();
}

let frame = 0;
function update() {
	frame = 0;
	const line = window.innerHeight * 0.25;
	let current = entries.value[0]?.id ?? '';
	for (const { id } of entries.value) {
		const el = document.getElementById(id);
		if (el && el.getBoundingClientRect().top <= line) current = id;
	}
	// At the very bottom, the last heading is the one being read
	if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
		current = entries.value.at(-1)?.id ?? current;
	}
	active.value = current;
	nextTick(place);
}
function onScroll() {
	if (!frame) frame = requestAnimationFrame(update);
}

onMounted(() => {
	collect();
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll, { passive: true });
});
watch(
	() => route.path,
	async () => {
		await nextTick();
		placed.value = false;
		collect();
	},
);
onBeforeUnmount(() => {
	window.removeEventListener('scroll', onScroll);
	window.removeEventListener('resize', onScroll);
	if (frame) cancelAnimationFrame(frame);
});
</script>

<template>
	<nav v-if="entries.length > 2" aria-label="On this page">
		<p class="mb-3 text-[0.8125rem] font-semibold text-ink-muted">On this page</p>
		<ol ref="list" class="relative list-none m-0 p-0 border-l border-line">
			<li
				v-if="marker"
				aria-hidden="true"
				class="ct-toc-marker"
				:class="{ 'is-placed': placed }"
				:style="{ translate: `0 ${marker.y}px`, height: `${marker.h}px` }"
			/>
			<li v-for="entry in entries" :key="entry.id">
				<a
					:href="`#${entry.id}`"
					:aria-current="active === entry.id ? 'location' : undefined"
					class="block py-1 text-[0.875rem] leading-snug no-underline transition-colors"
					:class="[
						entry.level === 3 ? 'pl-6' : 'pl-3.5',
						entry.text.endsWith('()') ? 'font-mono text-[0.8125rem]' : '',
						active === entry.id ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink',
					]"
				>{{ entry.text }}</a>
			</li>
		</ol>
	</nav>
</template>

<style scoped>
.ct-toc-marker {
	position: absolute;
	top: 0;
	left: -1px;
	width: 2px;
	border-radius: 2px;
	background: var(--ct-accent);
	pointer-events: none;
}
.ct-toc-marker.is-placed {
	transition:
		translate 180ms var(--ease-out),
		height 180ms var(--ease-out);
}
</style>
