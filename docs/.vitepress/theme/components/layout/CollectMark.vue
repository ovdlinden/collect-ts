<script setup lang="ts">
// The mark: a chain of three stops on one rail. The last stop, the result, is the accent.
withDefaults(defineProps<{ size?: number }>(), { size: 22 });
</script>

<template>
	<svg :width="size" :height="size" viewBox="0 0 32 32" fill="none" aria-hidden="true" class="shrink-0">
		<path d="M6 16h20" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
		<circle cx="6" cy="16" r="4" class="fill-surface" stroke="currentColor" stroke-width="2" />
		<circle cx="16" cy="16" r="3.25" class="fill-surface" stroke="currentColor" stroke-width="2" />
		<circle cx="26" cy="16" r="4.5" class="fill-accent" />
	</svg>
</template>
