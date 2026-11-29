<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import { onMounted, ref } from 'vue';
import { useHeadings } from '../../composables/headings.ts';
import { type ThemeConfig, useActive } from '../../site.ts';
import AppearanceMenu from './AppearanceMenu.vue';
import CollectMark from './CollectMark.vue';
import JumpMenu from './JumpMenu.vue';
import PageTitle from './PageTitle.vue';

/**
 * The header: the mark, the main sections, the page title once the page's own
 * title has scrolled away, and search, GitHub, appearance and (on small
 * screens) the menu. Search and the menu open through command invokers, so
 * they work before the page's scripts have loaded; browsers without invokers
 * get the same through the click handlers.
 */
const { theme } = useData<ThemeConfig>();
const { isActive, isWithin } = useActive();
const { collapsed } = useHeadings();

// ⌘K on Apple devices, Ctrl K elsewhere. Decided after mount, so the server render matches.
const shortcut = ref('Ctrl K');
const invokers = ref(true);
onMounted(() => {
	if (/Mac|iPhone|iPad/.test(navigator.platform)) shortcut.value = '⌘K';
	invokers.value = 'commandForElement' in HTMLButtonElement.prototype;
});

/** Opens a modal dialog by id, for browsers without command invokers. */
function open(id: string) {
	if (invokers.value) return;
	const dialog = document.getElementById(id);
	if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
}
</script>

<template>
	<header
		class="ct-header ct-bar sticky top-0 z-50 [view-transition-name:ct-header] h-[var(--ct-header)]"
		:class="{ 'is-collapsed': collapsed }"
	>
		<div class="ct-container h-full flex items-center gap-3 md:gap-6">
			<div class="grid min-w-0 flex-1 md:flex-none items-center [grid-template-areas:'stack']">
				<a :href="withBase('/')" class="[grid-area:stack] flex w-fit items-center gap-2.5 text-ink no-underline hover:opacity-75 transition-opacity" aria-label="collect-ts home">
					<CollectMark :size="24" />
					<span class="ct-wordmark font-display text-[1.125rem] font-bold tracking-[-0.02em]" aria-hidden="true">collect-ts</span>
				</a>
				<!-- Phones: the page title takes the wordmark's place, beside the mark. -->
				<div class="[grid-area:stack] md:hidden min-w-0 ml-[calc(24px+0.375rem)] flex">
					<PageTitle />
				</div>
			</div>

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

			<div class="hidden md:flex min-w-0 flex-1 items-center">
				<PageTitle />
			</div>

			<div class="ml-auto flex flex-none items-center gap-1.5">
				<button
					type="button"
					class="ct-hit flex items-center gap-2 h-9 w-9 md:w-auto justify-center md:justify-start md:pl-3 md:pr-2 rounded-full bg-surface-raised text-ink-muted shadow-[0_0_0_1px_var(--ct-line)] transition-[color,box-shadow] hover:text-ink hover:shadow-[0_0_0_1px_var(--ct-line-strong)] forced-colors:outline md:min-w-44"
					aria-keyshortcuts="Meta+K Control+K /"
					aria-haspopup="dialog"
					commandfor="ct-search"
					command="show-modal"
					@click="open('ct-search')"
				>
					<svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<circle cx="11" cy="11" r="7" />
						<path d="m20 20-3.5-3.5" />
					</svg>
					<span class="max-md:sr-only text-[0.875rem]">Search</span>
					<kbd class="hidden md:inline ml-auto px-1.5 py-0.5 rounded-md bg-fill font-sans text-[0.75rem] font-medium text-ink-muted" aria-hidden="true">{{ shortcut }}</kbd>
				</button>

				<a
					:href="theme.github"
					class="ct-hit max-sm:hidden size-9 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors"
					aria-label="collect-ts on GitHub"
				>
					<svg class="size-[1.125rem]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
						<path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
					</svg>
				</a>

				<AppearanceMenu />

				<button
					type="button"
					class="ct-hit lg:hidden size-10 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors"
					aria-label="Open menu"
					aria-haspopup="dialog"
					commandfor="ct-menu"
					command="show-modal"
					@click="open('ct-menu')"
				>
					<svg class="ct-menu-glyph size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
						<line x1="4" y1="8" x2="20" y2="8" />
						<line x1="4" y1="16" x2="20" y2="16" />
					</svg>
				</button>
			</div>
		</div>
		<JumpMenu />
	</header>
</template>
