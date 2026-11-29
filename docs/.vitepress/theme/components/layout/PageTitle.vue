<script setup lang="ts">
import { computed } from 'vue';
import { useHeadings } from '../../composables/headings.ts';

/**
 * The page title in the header, once the page's own title has scrolled under
 * it: the page, and the section you are reading. It opens the jump menu
 * (JumpMenu.vue), the way an iOS title opens a menu of where you can go.
 * When it shows is up to styles/controls.css.
 */
const { title, entries, active } = useHeadings();
const section = computed(() => entries.value.find((entry) => entry.id === active.value));
</script>

<template>
	<button
		v-if="title && entries.length"
		type="button"
		class="ct-pagetitle ct-hit flex min-w-0 max-w-full items-center gap-1.5 h-8 pl-2.5 pr-2 rounded-full text-[0.9375rem] text-ink hover:bg-fill [anchor-name:--ct-jump]"
		popovertarget="ct-jump"
		aria-haspopup="menu"
	>
		<span class="truncate font-semibold" :class="{ 'max-sm:hidden': section }">{{ title }}</span>
		<template v-if="section">
			<svg class="max-sm:hidden size-3.5 flex-none text-ink-tertiary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="m9 6 6 6-6 6" />
			</svg>
			<span class="truncate" :class="section.code ? 'font-mono text-[0.875rem]' : ''">{{ section.text }}</span>
		</template>
		<span class="sr-only">, jump to a section</span>
		<svg class="size-3.5 flex-none text-ink-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="m6 9 6 6 6-6" />
		</svg>
	</button>
</template>
