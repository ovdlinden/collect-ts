<script setup lang="ts">
import { computed } from 'vue';
import { withBase } from 'vitepress';

const props = defineProps<{ code: string }>();

// Same encoding the playground reads from location.hash
const href = computed(() => withBase(`/playground#${btoa(encodeURIComponent(props.code))}`));
</script>

<template>
	<a
		:href="href"
		class="ml-2 inline-flex items-center align-middle rounded-md border border-[var(--vp-c-divider)] px-2 py-0.5 font-sans text-xs font-medium text-[var(--vp-c-text-2)] no-underline transition-colors hover:border-[var(--vp-c-brand-1)] hover:text-[var(--vp-c-brand-1)]"
		title="Open this example in the playground"
		>Try it</a
	>
</template>
