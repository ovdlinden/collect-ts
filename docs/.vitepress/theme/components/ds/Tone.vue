<script setup lang="ts">
/**
 * A chip whose colour says something about data. `positive` is faster or
 * passing, `caution` is slower, `negative` is failing. `accent` and
 * `complement` name Collection and LazyCollection; `neutral` says nothing.
 */
withDefaults(defineProps<{ tone?: 'positive' | 'caution' | 'negative' | 'accent' | 'complement' | 'neutral' }>(), {
	tone: 'neutral',
});
</script>

<template>
	<span
		class="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[0.8125rem] font-semibold whitespace-nowrap tabular-nums"
		:class="{
			'bg-positive-soft text-positive-ink': tone === 'positive',
			'bg-caution-soft text-caution-ink': tone === 'caution',
			'bg-negative-soft text-negative-ink': tone === 'negative',
			'bg-accent-soft text-accent-ink': tone === 'accent',
			'bg-complement-soft text-complement-ink': tone === 'complement',
			'bg-fill text-ink-muted': tone === 'neutral',
		}"
	><slot /></span>
</template>
