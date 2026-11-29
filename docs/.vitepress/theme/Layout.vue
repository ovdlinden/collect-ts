<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import { computed, defineAsyncComponent } from 'vue';
import CopyAsMarkdown from './components/CopyAsMarkdown.vue';
// The search dialog renders with the page, so the header can open it before scripts load; its index loads on first use.
import FastSearch from './components/FastSearch.vue';
import DocFooter from './components/layout/DocFooter.vue';
import MenuSheet from './components/layout/MenuSheet.vue';
import PageToc from './components/layout/PageToc.vue';
import PlaygroundHost from './components/PlaygroundHost.vue';
import SidebarNav from './components/layout/SidebarNav.vue';
import SiteFooter from './components/layout/SiteFooter.vue';
import SiteHeader from './components/layout/SiteHeader.vue';
import { provideHeadings } from './composables/headings.ts';
import { type ThemeConfig, useActive } from './site.ts';

const TypeTip = defineAsyncComponent(() => import('./components/TypeTip.vue'));

/*
 * Three page shapes, picked by `layout` in a page's frontmatter:
 *   doc (default)  sidebar, the page, and its contents on wide screens
 *   home           the full width, for pages that open with a Hero
 *   page           one centred column without the sidebar, such as the design system
 *   full           the bare full width, for the playground
 */
const { page, frontmatter, theme } = useData<ThemeConfig>();
const { isActive } = useActive();
// The page's headings and the one you are reading, for the contents and the header's title.
provideHeadings();

const layout = computed<'doc' | 'home' | 'page' | 'full'>(() => {
	const value = frontmatter.value.layout;
	return value === 'home' || value === 'page' || value === 'full' ? value : 'doc';
});

const group = computed(() => theme.value.sidebar.find((g) => g.items.some((item) => isActive(item.link)))?.text);

</script>

<template>
	<div class="ct-shell min-h-screen flex flex-col">
		<a
			href="#main"
			class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-3 focus:py-2 focus:rounded-lg focus:bg-surface-raised focus:text-sm"
		>Skip to content</a>

		<SiteHeader />
		<MenuSheet />

		<main id="main" class="flex-1">
			<div v-if="page.isNotFound" class="ct-container py-24 ct-prose">
				<h1>This page moved or never existed</h1>
				<p>The method reference and the guides live at new addresses since 1.0.</p>
				<p>
					<a :href="withBase('/reference/')">Find a method</a> or <a :href="withBase('/guide/quick-start')">start with the quick start</a>.
				</p>
			</div>

			<Content v-else-if="layout === 'full'" />

			<Content v-else-if="layout === 'home'" class="ct-home ct-container" />

			<div v-else-if="layout === 'page'" class="ct-container pt-12 lg:pt-16">
				<Content class="ct-prose ct-page mx-auto" />
			</div>

			<div v-else class="ct-container ct-doc-grid">
				<div class="ct-sidebar hidden lg:block">
					<div class="sticky top-[var(--ct-header)] max-h-[calc(100vh-var(--ct-header))] overflow-y-auto overscroll-contain py-10 pr-4 [view-transition-name:ct-sidebar]">
						<SidebarNav />
					</div>
				</div>

				<div class="min-w-0 pt-10 lg:pt-14 pb-8">
					<p v-if="group" data-ct-group class="[view-transition-name:ct-group] mb-3 supports-[text-box:trim-both_cap_alphabetic]:mb-5 text-[0.9375rem] font-semibold text-accent-ink">{{ group }}</p>
					<Content class="ct-prose" />
					<DocFooter />
				</div>

				<div class="ct-toc hidden xl:block">
					<div class="sticky top-[var(--ct-header)] max-h-[calc(100vh-var(--ct-header))] overflow-y-auto py-14 flex flex-col gap-8 [view-transition-name:ct-toc]">
						<PageToc />
						<div class="pt-6 border-t border-line">
							<CopyAsMarkdown />
						</div>
					</div>
				</div>
			</div>
		</main>

		<SiteFooter v-if="layout !== 'full'" />
		<FastSearch />
		<TypeTip />
		<PlaygroundHost />
	</div>
</template>

<style>
@reference "./styles/tailwind.css";

.ct-container {
	--ct-gutter: max(1rem, env(safe-area-inset-left, 0px));
	width: 100%;
	max-width: 90rem;
	margin-inline: auto;
	padding-left: var(--ct-gutter);
	padding-right: max(1rem, env(safe-area-inset-right, 0px));
}
@media (min-width: 640px) {
	.ct-container {
		--ct-gutter: 1.5rem;
		padding-inline: 1.5rem;
	}
}
@media (min-width: 1024px) {
	.ct-container {
		--ct-gutter: 2.5rem;
		padding-inline: 2.5rem;
	}
}

.ct-doc-grid {
	display: grid;
	grid-template-columns: minmax(0, 1fr);
}
@media (min-width: 1024px) {
	.ct-doc-grid {
		grid-template-columns: var(--ct-sidebar) minmax(0, 1fr);
		column-gap: 3.5rem;
	}
}
@media (min-width: 1280px) {
	.ct-doc-grid {
		grid-template-columns: var(--ct-sidebar) minmax(0, var(--ct-wide)) var(--ct-toc);
		column-gap: 4rem;
		justify-content: space-between;
	}
}

.ct-page {
	max-width: var(--ct-wide);
}

/*
 * The page's title runs a view timeline the header reads: as the title slides
 * under the header, the header's page title appears (styles/controls.css).
 */
.ct-shell {
	timeline-scope: --ct-title;
}
.ct-prose > h1,
.ct-prose > div > h1 {
	/* The title morphs from page to page (composables/pageMotion.ts). */
	view-transition-name: ct-title;
	view-timeline: --ct-title block;
	view-timeline-inset: var(--ct-header) 0;
}
</style>
