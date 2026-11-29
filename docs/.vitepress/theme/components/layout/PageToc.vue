<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useHeadings } from '../../composables/headings.ts';

// The page's h2 and h3 headings, with the one you are reading marked. Hidden when a page has fewer than three.
const { entries, active } = useHeadings();
const current = computed(() => active.value || entries.value[0]?.id || '');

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

watch(entries, () => (placed.value = false));
// Measured in the next frame, with that frame's layout, rather than forcing one right after the update.
let frame = 0;
watch(
	[current, entries],
	() => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(place);
	},
	{ flush: 'post' },
);
</script>

<template>
	<nav v-if="entries.length > 2" aria-label="On this page">
		<p class="mb-3 text-[0.8125rem] font-semibold text-ink-muted">On this page</p>
		<ol ref="list" class="relative list-none m-0 p-0 border-l border-line">
			<!-- The bar is 16px tall and scaled to the link, so it moves on the compositor, not through layout. -->
			<li
				v-if="marker"
				aria-hidden="true"
				class="ct-toc-marker"
				:class="{ 'is-placed': placed }"
				:style="{ translate: `0 ${marker.y}px`, scale: `1 ${marker.h / 16}` }"
			/>
			<li v-for="entry in entries" :key="entry.id">
				<a
					:href="`#${entry.id}`"
					:aria-current="current === entry.id ? 'location' : undefined"
					class="block py-1 text-[0.875rem] leading-snug no-underline transition-colors"
					:class="[
						entry.level === 3 ? 'pl-6' : 'pl-3.5',
						entry.code ? 'font-mono text-[0.8125rem]' : '',
						current === entry.id ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink',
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
	height: 16px;
	border-radius: 2px;
	background: var(--ct-accent);
	transform-origin: top;
	pointer-events: none;
}
.ct-toc-marker.is-placed {
	transition:
		translate var(--ct-motion-snappy),
		scale var(--ct-motion-snappy);
}
@media (prefers-reduced-motion: reduce) {
	.ct-toc-marker.is-placed {
		transition: none;
	}
}
@media (forced-colors: active) {
	.ct-toc-marker {
		forced-color-adjust: none;
		background: Highlight;
	}
}
</style>
