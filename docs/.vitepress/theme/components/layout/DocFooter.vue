<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import { computed } from 'vue';
import { travel } from '../../composables/viewTransitions.ts';
import { type ThemeConfig, usePrevNext } from '../../site.ts';
import CopyAsMarkdown from '../CopyAsMarkdown.vue';

// Under every doc page: where the page's text lives, and the pages before and after it.
const { page, frontmatter, theme } = useData<ThemeConfig>();
const links = usePrevNext();

// Generated reference pages name their real source in frontmatter.
const source = computed<string>(() => frontmatter.value.source ?? `docs/${page.value.relativePath}`);
const editUrl = computed(() => theme.value.editLink.replace(':path', source.value));
</script>

<template>
	<footer class="mt-24 flex flex-col gap-8">
		<div class="flex flex-wrap items-center justify-between gap-4 text-sm text-ink-muted">
			<a :href="editUrl" class="no-prose underline decoration-line-strong underline-offset-[3px] hover:text-ink hover:decoration-accent transition-colors">
				Edit {{ frontmatter.source ? 'the source of this page' : 'this page' }} on GitHub
			</a>
			<CopyAsMarkdown class="xl:hidden" />
		</div>
		<nav v-if="links.prev || links.next" aria-label="Previous and next page" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
			<a
				v-if="links.prev"
				:href="withBase(links.prev.link)"
				@pointerdown="travel('back')"
				@keydown.enter="travel('back')"
				class="ct-panel flex flex-col gap-1 px-5 py-4 no-underline transition-shadow hover:shadow-[0_0_0_1px_var(--ct-line-strong)]"
			>
				<span class="text-[0.8125rem] text-ink-muted">Previous</span>
				<span class="font-semibold text-ink">{{ links.prev.text }}</span>
			</a>
			<span v-else aria-hidden="true" class="hidden sm:block" />
			<a
				v-if="links.next"
				:href="withBase(links.next.link)"
				@pointerdown="travel('forward')"
				@keydown.enter="travel('forward')"
				class="ct-panel flex flex-col gap-1 px-5 py-4 text-right no-underline transition-shadow hover:shadow-[0_0_0_1px_var(--ct-line-strong)]"
			>
				<span class="text-[0.8125rem] text-ink-muted">Next</span>
				<span class="font-semibold text-ink">{{ links.next.text }}</span>
			</a>
		</nav>
	</footer>
</template>
