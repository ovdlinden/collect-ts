<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import type { ThemeConfig } from '../../site.ts';
import CollectMark from './CollectMark.vue';

const { theme } = useData<ThemeConfig>();

const links = [
	{ text: 'Quick start', link: '/guide/quick-start' },
	{ text: 'Reference', link: '/reference/' },
	{ text: 'Playground', link: '/playground' },
	{ text: 'Performance', link: '/guide/performance' },
	{ text: 'Design system', link: '/design-system' },
];
</script>

<template>
	<footer class="mt-32 border-t border-line">
		<div class="ct-container py-14 flex flex-col md:flex-row md:items-end justify-between gap-10">
			<div>
				<CollectMark :size="30" />
				<p class="mt-5 font-display text-[1.625rem] font-bold leading-tight tracking-[-0.03em] text-balance">Laravel's collections, typed for TypeScript.</p>
				<p class="mt-2 text-sm text-ink-muted">
					Version {{ theme.version }}, in step with Laravel {{ theme.laravelVersion }}. MIT licensed.
				</p>
			</div>
			<nav aria-label="Footer" class="flex flex-wrap gap-x-6 gap-y-2">
				<a
					v-for="item in links"
					:key="item.link"
					:href="withBase(item.link)"
					class="text-sm text-ink-muted no-underline hover:text-ink transition-colors"
				>{{ item.text }}</a>
				<a :href="theme.github" class="text-sm text-ink-muted no-underline hover:text-ink transition-colors">GitHub</a>
			</nav>
		</div>
	</footer>
</template>
