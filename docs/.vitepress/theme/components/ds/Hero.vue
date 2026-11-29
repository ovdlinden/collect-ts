<script setup lang="ts">
import { withBase } from 'vitepress';
import InstallTabs from './InstallTabs.vue';
import Rail from './Rail.vue';

/**
 * The home page's opening: the title, what collect-ts is, how to install it,
 * and the chain as a rail beside it. `ideas` are the page's three ideas, set
 * under the opening. Made by `<!-- ct:hero -->` from the page's h1, its
 * paragraphs and the ordered list after them.
 */
defineProps<{ title: string; ideas?: string[] }>();

const eager = [
	{ code: 'collect(users)', count: '1,000,000' },
	{ code: ".where('active', true)", count: '412,008' },
	{ code: ".pluck('email')", count: '412,008' },
	{ code: '.take(10)', count: '10' },
];
const lazy = [
	{ code: 'collect(users).lazy()', count: '24' },
	{ code: ".where('active', true)", count: '10' },
	{ code: ".pluck('email')", count: '10' },
	{ code: '.take(10)', count: '10' },
];
</script>

<template>
	<header class="ct-hero pt-14 pb-6 lg:pt-24 lg:pb-12">
		<div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-16 gap-y-12 items-center">
			<div class="min-w-0">
				<h1 class="m-0 font-display text-[clamp(2.75rem,1.6rem+4.6vw,5.25rem)] font-bold tracking-[-0.045em] leading-[0.95] text-balance">{{ title }}</h1>
				<div class="ct-hero-lead mt-7 max-w-[36rem] text-[1.1875rem] sm:text-[1.3125rem] leading-[1.5] text-ink-muted">
					<slot />
				</div>
				<div class="mt-9 flex flex-wrap items-end gap-4">
					<InstallTabs />
					<a
						:href="withBase('/guide/quick-start')"
						class="inline-flex items-center h-11 px-5 rounded-full bg-ink text-surface text-[0.9875rem] font-semibold no-underline transition-opacity hover:opacity-85"
					>Read the quick start</a>
				</div>
			</div>
			<div class="ct-panel min-w-0 p-6 sm:p-7 flex flex-col gap-7">
				<Rail :steps="eager" mode="eager" title="reads every item" />
				<Rail :steps="lazy" mode="lazy" title="stops at ten" note="Items reaching each step, for 1,000,000 users of whom 41% are active." />
			</div>
		</div>
		<ul v-if="ideas?.length" class="list-none m-0 mt-16 lg:mt-24 p-0 grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-8">
			<li v-for="(idea, i) in ideas" :key="i" class="ct-idea border-t border-line pt-5 text-[1.0625rem] leading-[1.55] text-ink-muted text-pretty" v-html="idea" />
		</ul>
	</header>
</template>

<style scoped>
.ct-hero-lead :deep(p + p) {
	margin-top: 1rem;
}
.ct-hero-lead :deep(code),
.ct-idea :deep(code) {
	font-size: 0.88em;
	background: var(--ct-fill);
	padding: 0.1em 0.35em;
	border-radius: 0.375rem;
	color: var(--ct-ink);
}
.ct-idea :deep(strong) {
	display: block;
	margin-bottom: 0.375rem;
	font-family: var(--font-display);
	font-size: 1.25rem;
	font-weight: 700;
	letter-spacing: -0.02em;
	color: var(--ct-ink);
}
</style>
