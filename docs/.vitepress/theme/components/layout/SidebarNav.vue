<script setup lang="ts">
import { useData, withBase } from 'vitepress';
import { type ThemeConfig, useActive } from '../../site.ts';

// The pages as stops on a rail, one rail per group. The page you are on is the filled stop.
const { theme } = useData<ThemeConfig>();
const { isActive } = useActive();
</script>

<template>
	<nav aria-label="Pages" class="flex flex-col gap-8">
		<section v-for="group in theme.sidebar" :key="group.text">
			<h2 class="mb-2 pl-6 text-[0.8125rem] font-semibold text-ink">{{ group.text }}</h2>
			<ol class="ct-rail list-none m-0 p-0">
				<li v-for="item in group.items" :key="item.link">
					<a
						:href="withBase(item.link)"
						:aria-current="isActive(item.link) ? 'page' : undefined"
						class="ct-rail-stop group flex items-center justify-between gap-3 py-[0.3125rem] pl-6 pr-2 rounded-md text-[0.9375rem] leading-snug no-underline transition-colors"
						:class="isActive(item.link) ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'"
					>
						<span class="ct-rail-dot" aria-hidden="true" />
						<span>{{ item.text }}</span>
						<span v-if="item.count" class="text-xs font-medium tabular-nums text-ink-tertiary">{{ item.count }}</span>
					</a>
				</li>
			</ol>
		</section>
	</nav>
</template>

<style scoped>
/* The rail: a thin line through every stop of a group. */
@media (pointer: coarse) {
	.ct-rail-stop {
		min-height: var(--ct-hit);
	}
}
.ct-rail {
	position: relative;
}
.ct-rail::before {
	content: '';
	position: absolute;
	left: 0.4375rem;
	top: 0.875rem;
	bottom: 0.875rem;
	width: 1px;
	background: var(--ct-line-strong);
}
.ct-rail-stop {
	position: relative;
}
.ct-rail-dot {
	position: absolute;
	left: 0.1875rem;
	top: 50%;
	width: 0.5625rem;
	height: 0.5625rem;
	margin-top: -0.28125rem;
	border-radius: 50%;
	corner-shape: round;
	background: var(--ct-surface);
	box-shadow: inset 0 0 0 1.5px var(--ct-ink-tertiary);
	transition: box-shadow var(--ct-motion-quick), background-color var(--ct-motion-quick);
}
.ct-rail-stop:hover .ct-rail-dot {
	box-shadow: inset 0 0 0 1.5px var(--ct-ink-muted);
}
/* The page you are on. On a page change this stop slides to the new page (composables/viewTransitions.ts). */
.ct-rail-stop[aria-current='page'] .ct-rail-dot {
	background: var(--ct-accent);
	box-shadow: 0 0 0 3px var(--ct-accent-soft);
	view-transition-name: ct-rail-current;
}
/* Forced colours: the stops keep their shape in the system's colours. */
@media (forced-colors: active) {
	.ct-rail-dot {
		forced-color-adjust: none;
		background: Canvas;
		box-shadow: inset 0 0 0 1.5px CanvasText;
	}
	.ct-rail-stop[aria-current='page'] .ct-rail-dot {
		background: Highlight;
		box-shadow: none;
	}
}
/* Reduce Motion: the stop doesn't slide, it fades in place with the rest of the sidebar. */
@media (prefers-reduced-motion: reduce) {
	.ct-rail-stop[aria-current='page'] .ct-rail-dot {
		view-transition-name: none;
	}
}
</style>
