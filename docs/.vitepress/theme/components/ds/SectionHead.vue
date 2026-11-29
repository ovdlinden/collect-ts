<script setup lang="ts">
// A section's label above its heading on the home page: what the section is about, on a stop of the rail.
defineProps<{ label: string }>();
</script>

<template>
	<div class="ct-sechead flex items-center gap-3 text-[0.9375rem] font-semibold text-accent-ink">
		<span class="ct-sechead-dot" aria-hidden="true" />
		<span>{{ label }}</span>
	</div>
</template>

<style scoped>
.ct-sechead-dot {
	width: 0.625rem;
	height: 0.625rem;
	border-radius: 50%;
	corner-shape: round;
	background: var(--ct-accent);
	box-shadow: 0 0 0 3px var(--ct-accent-soft);
}
</style>
