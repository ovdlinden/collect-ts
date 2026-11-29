<script setup lang="ts">
import { withBase } from 'vitepress';
import InstallTabs from './InstallTabs.vue';
import TypeChain from './TypeChain.vue';

/**
 * The home page's opening: the title, what collect-ts is, how to install it,
 * and a chain beside it with the type after every call, from the compiler.
 * `ideas` are the page's three ideas, set under the opening. Made by
 * `<!-- ct:hero -->` from the page's h1, its paragraphs, the ordered list
 * after them and the chain's code block.
 */
defineProps<{
	title: string;
	ideas?: string[];
	chain?: { code: string; type: string; completions?: string[] }[];
	compiler?: string;
}>();
</script>

<template>
	<header class="ct-hero pt-14 pb-6 lg:pt-24 lg:pb-12">
		<div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-16 gap-y-12 items-center">
			<div class="min-w-0">
				<h1 class="m-0 font-display text-[clamp(2.75rem,1.6rem+4.6vw,5.25rem)] font-bold tracking-[-0.015em] leading-[0.95] text-balance [text-box:trim-both_cap_alphabetic]">{{ title }}</h1>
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
			<TypeChain v-if="chain?.length" :steps="chain" :compiler="compiler" class="min-w-0" />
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
	letter-spacing: -0.01em;
	color: var(--ct-ink);
}
</style>
