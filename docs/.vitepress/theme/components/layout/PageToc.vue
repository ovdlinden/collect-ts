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
		<ol class="list-none m-0 p-0 border-l border-line">
			<li v-for="entry in entries" :key="entry.id">
				<a
					:href="`#${entry.id}`"
					:aria-current="active === entry.id ? 'location' : undefined"
					class="-ml-px block border-l py-1 text-[0.875rem] leading-snug no-underline transition-colors"
					:class="[
						entry.level === 3 ? 'pl-6' : 'pl-3.5',
						entry.text.endsWith('()') ? 'font-mono text-[0.8125rem]' : '',
						active === entry.id ? 'border-accent text-ink font-medium' : 'border-transparent text-ink-muted hover:text-ink',
					]"
				>{{ entry.text }}</a>
			</li>
		</ol>
	</nav>
</template>
