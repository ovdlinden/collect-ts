<script setup lang="ts">
// One number and what it measures. The number is the point; the label says what it counts.
defineProps<{ value: string; label: string; tone?: 'accent' | 'complement' | 'positive' }>();
</script>

<template>
	<div class="ct-stat flex flex-col gap-1.5 supports-[text-box:trim-both_cap_alphabetic]:gap-3 pt-3 border-t-2" :class="tone === 'complement' ? 'border-complement' : tone === 'positive' ? 'border-positive' : 'border-accent'">
		<span class="font-display text-[2rem] font-bold leading-none tracking-[-0.015em] tabular-nums text-ink [text-box:trim-both_cap_alphabetic]">{{ value }}</span>
		<span class="text-[0.9375rem] leading-snug text-ink-muted">{{ label }}</span>
	</div>
</template>
