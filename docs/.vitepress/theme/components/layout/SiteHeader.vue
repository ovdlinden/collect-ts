<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import { onMounted, ref } from 'vue';
import { crossfade } from '../../composables/viewTransitions.ts';
import { type ThemeConfig, useActive } from '../../site.ts';
import CollectMark from './CollectMark.vue';

defineProps<{ menuOpen: boolean; hasMenu: boolean }>();
const emit = defineEmits<{ toggleMenu: [] }>();

const { theme, isDark } = useData<ThemeConfig>();
const { isActive, isWithin } = useActive();

// ⌘K on Apple devices, Ctrl K elsewhere. Decided after mount, so the server render matches.
const shortcut = ref('Ctrl K');
onMounted(() => {
	if (/Mac|iPhone|iPad/.test(navigator.platform)) shortcut.value = '⌘K';
});

function openSearch() {
	document.dispatchEvent(new CustomEvent('open-search'));
}
</script>

<template>
	<header class="sticky top-0 z-50 [view-transition-name:ct-header] h-[var(--ct-header)] border-b border-line bg-surface/85 backdrop-blur-xl backdrop-saturate-150">
		<div class="ct-container h-full flex items-center gap-6">
			<a :href="withBase('/')" class="flex items-center gap-2.5 text-ink no-underline shrink-0 hover:opacity-75 transition-opacity">
				<CollectMark :size="24" />
				<span class="font-display text-[1.125rem] font-bold tracking-[-0.03em]">collect-ts</span>
			</a>

			<nav class="hidden md:flex items-center gap-1" aria-label="Main">
				<a
					v-for="item in theme.nav"
					:key="item.link"
					:href="withBase(item.link)"
					:aria-current="isActive(item.link) || (item.match && isWithin(item.match)) ? 'page' : undefined"
					class="px-3 py-1.5 rounded-full text-[0.9375rem] no-underline transition-colors"
					:class="isActive(item.link) || (item.match && isWithin(item.match)) ? 'text-ink font-semibold bg-fill' : 'text-ink-muted hover:text-ink'"
				>{{ item.text }}</a>
			</nav>

			<div class="ml-auto flex items-center gap-1.5">
				<button
					type="button"
					class="flex items-center gap-2 h-9 pl-3 pr-2 rounded-full bg-surface-raised text-ink-muted shadow-[0_0_0_1px_var(--ct-line)] transition-[color,box-shadow] hover:text-ink hover:shadow-[0_0_0_1px_var(--ct-line-strong)] md:min-w-44"
					aria-label="Search the docs"
					@click="openSearch"
				>
					<svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<circle cx="11" cy="11" r="7" />
						<path d="m20 20-3.5-3.5" />
					</svg>
					<span class="hidden md:inline text-[0.875rem]">Search</span>
					<kbd class="hidden md:inline ml-auto px-1.5 py-0.5 rounded-md bg-fill font-sans text-[0.75rem] font-medium text-ink-muted">{{ shortcut }}</kbd>
				</button>

				<a
					:href="theme.github"
					class="size-9 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors"
					aria-label="collect-ts on GitHub"
				>
					<svg class="size-[1.125rem]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
						<path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
					</svg>
				</a>

				<button
					type="button"
					class="size-9 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors"
					:aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
					@click="crossfade(() => (isDark = !isDark))"
				>
					<svg v-if="isDark" class="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
						<circle cx="12" cy="12" r="4.5" />
						<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
					</svg>
					<svg v-else class="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
					</svg>
				</button>

				<button
					v-if="hasMenu"
					type="button"
					class="lg:hidden size-10 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors"
					:aria-expanded="menuOpen"
					aria-controls="ct-menu"
					:aria-label="menuOpen ? 'Close menu' : 'Open menu'"
					@click="emit('toggleMenu')"
				>
					<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
						<path v-if="menuOpen" d="M6 6l12 12M18 6L6 18" />
						<path v-else d="M4 8h16M4 16h16" />
					</svg>
				</button>
			</div>
		</div>
	</header>
</template>
