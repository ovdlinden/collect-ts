<script setup lang="ts">
// Two ways to write the same thing, side by side on wide screens. Made by `<!-- ct:compare -->`.
defineProps<{ before: string; after: string }>();
</script>

<template>
	<div class="ct-compare ct-wide grid grid-cols-1 md:grid-cols-2 gap-3">
		<figure class="m-0 min-w-0 flex flex-col">
			<figcaption class="mb-2 text-[0.875rem] font-semibold text-ink-muted">{{ before }}</figcaption>
			<div class="ct-compare-code flex-1"><slot name="before" /></div>
		</figure>
		<figure class="m-0 min-w-0 flex flex-col">
			<figcaption class="mb-2 text-[0.875rem] font-semibold text-accent-ink">{{ after }}</figcaption>
			<div class="ct-compare-code is-after flex-1"><slot name="after" /></div>
		</figure>
	</div>
</template>

<style scoped>
.ct-compare-code {
	display: flex;
	min-width: 0;
}
.ct-compare-code > :deep(div[class*='language-']) {
	flex: 1;
	min-width: 0;
	margin: 0;
	max-width: none;
}
.ct-compare-code :deep(span.lang) {
	display: none;
}
.ct-compare-code.is-after > :deep(div[class*='language-']) {
	box-shadow: inset 0 0 0 1px var(--ct-accent);
}
</style>
