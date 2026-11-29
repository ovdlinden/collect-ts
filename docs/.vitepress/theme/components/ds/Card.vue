<script setup lang="ts">
// One idea with a title and a sentence or two. With `href`, the whole card is a link.
defineProps<{ href?: string }>();
</script>

<template>
	<component
		:is="href ? 'a' : 'div'"
		:href="href"
		class="ct-card ct-panel flex flex-col gap-2 p-6 no-underline text-ink"
		:class="href && 'transition-shadow hover:shadow-[0_0_0_1px_var(--ct-line-strong)]'"
	>
		<p class="m-0 font-display text-[1.1875rem] font-bold tracking-[-0.02em] leading-snug"><slot name="title" /></p>
		<p class="m-0 text-[0.9875rem] leading-relaxed text-ink-muted"><slot /></p>
	</component>
</template>
