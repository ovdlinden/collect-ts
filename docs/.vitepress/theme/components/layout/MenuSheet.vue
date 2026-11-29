<script setup lang="ts">
import { useData, useRoute, withBase } from 'vitepress';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { type ThemeConfig, useActive } from '../../site.ts';
import CollectMark from './CollectMark.vue';
import SidebarNav from './SidebarNav.vue';

/**
 * The pages, on screens too small for the sidebar: a modal dialog over the
 * whole page, opened by the header's menu button. Being a modal dialog, it
 * keeps focus inside, makes the page behind inert and closes on Escape, all
 * without script. It closes when you pick a page. The motion is in
 * styles/controls.css.
 */
const { theme } = useData<ThemeConfig>();
const { isActive, isWithin } = useActive();
const route = useRoute();
const dialog = ref<HTMLDialogElement>();

watch(
	() => route.path,
	() => dialog.value?.close(),
);

// Wide enough for the sidebar: the sheet has no reason to stay open.
let wide: MediaQueryList | undefined;
const onWide = (event: MediaQueryListEvent) => {
	if (event.matches) dialog.value?.close();
};
onMounted(() => {
	wide = matchMedia('(min-width: 1024px)');
	wide.addEventListener('change', onWide);
});
onBeforeUnmount(() => wide?.removeEventListener('change', onWide));

function close() {
	if (!('commandForElement' in HTMLButtonElement.prototype)) dialog.value?.close();
}
</script>

<template>
	<dialog id="ct-menu" ref="dialog" class="ct-sheet" aria-label="Menu">
		<div class="flex h-full flex-col">
			<div class="ct-container flex-none h-[var(--ct-header)] flex items-center">
				<a :href="withBase('/')" class="flex items-center gap-2.5 text-ink no-underline" aria-label="collect-ts home">
					<CollectMark :size="24" />
					<span class="font-display text-[1.125rem] font-bold tracking-[-0.02em]" aria-hidden="true">collect-ts</span>
				</a>
				<button
					type="button"
					class="ct-hit ml-auto size-10 grid place-items-center rounded-full text-ink hover:bg-fill transition-colors"
					aria-label="Close menu"
					commandfor="ct-menu"
					command="close"
					autofocus
					@click="close"
				>
					<svg class="ct-menu-glyph is-close size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
						<line x1="4" y1="8" x2="20" y2="8" />
						<line x1="4" y1="16" x2="20" y2="16" />
					</svg>
				</button>
			</div>

			<div class="ct-sheet-body ct-container flex-1 overflow-y-auto overscroll-contain pt-4 pb-10 flex flex-col gap-8">
				<nav aria-label="Main" class="md:hidden flex flex-col [--ct-delay:0ms]">
					<a
						v-for="item in theme.nav"
						:key="item.link"
						:href="withBase(item.link)"
						:aria-current="isActive(item.link) || (item.match && isWithin(item.match)) ? 'page' : undefined"
						class="flex items-center min-h-12 border-b border-line font-display text-[1.375rem] font-bold tracking-[-0.01em] no-underline"
						:class="isActive(item.link) || (item.match && isWithin(item.match)) ? 'text-ink' : 'text-ink-muted'"
					>{{ item.text }}</a>
				</nav>
				<div class="[--ct-delay:30ms]">
					<SidebarNav />
				</div>
				<a
					:href="theme.github"
					class="[--ct-delay:50ms] flex items-center gap-2.5 min-h-11 text-[0.9375rem] text-ink-muted no-underline hover:text-ink"
				>
					<svg class="size-[1.125rem]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
						<path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
					</svg>
					collect-ts on GitHub
				</a>
			</div>
		</div>
	</dialog>
</template>

<style scoped>
/*
 * Glass, a little denser than the header's, so the page behind reads as a blur
 * and not as words. On the dialog itself: a child's blur couldn't see the page
 * while the dialog fades in.
 */
.ct-sheet {
	background: color-mix(in srgb, var(--ct-surface) 88%, transparent);
	-webkit-backdrop-filter: blur(24px) saturate(1.8);
	backdrop-filter: blur(24px) saturate(1.8);
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
	.ct-sheet {
		background: var(--ct-surface);
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
	.ct-sheet {
		background: var(--ct-surface);
	}
}
</style>
