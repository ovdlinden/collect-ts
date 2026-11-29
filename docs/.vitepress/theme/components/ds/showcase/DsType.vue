<script setup lang="ts">
// The type styles. Bricolage Grotesque for display and headings, Figtree for reading, Geist Mono for code.
const STYLES = [
	{
		name: 'Display',
		spec: 'Bricolage Grotesque, 700, 84px',
		sample: 'Write the chain, read the result',
		cls: 'font-display text-[2.75rem] lg:text-[5.25rem] font-bold tracking-[-0.015em] leading-[0.95]',
	},
	{
		name: 'Heading',
		spec: 'Bricolage Grotesque, 700, 36px',
		sample: 'Keys survive every step',
		cls: 'font-display text-[1.75rem] lg:text-[2.25rem] font-bold tracking-[-0.012em] leading-[1.08]',
	},
	{
		name: 'Body',
		spec: 'Figtree, 400, 17px',
		sample: 'Every method returns a new collection. The original stays as it was, so you can branch a chain and keep both.',
		cls: 'text-[1.0625rem] leading-[1.7] max-w-[40rem]',
	},
	{
		name: 'Label',
		spec: 'Figtree, 600, 13px',
		sample: 'On this page',
		cls: 'text-[0.8125rem] font-semibold text-ink-muted',
	},
	{
		name: 'Code',
		spec: 'Geist Mono, 400, 14px',
		sample: "collect(users).where('active', true).pluck('email')",
		cls: 'font-mono text-[0.875rem] [overflow-wrap:anywhere]',
	},
];
</script>

<template>
	<div class="ct-wide ct-panel">
		<div
			v-for="s in STYLES"
			:key="s.name"
			class="grid grid-cols-1 md:grid-cols-[10rem_minmax(0,1fr)] gap-x-8 gap-y-2 px-5 sm:px-6 py-6 border-t border-line first:border-t-0"
		>
			<span class="flex flex-col gap-0.5">
				<span class="text-[0.9375rem] font-semibold">{{ s.name }}</span>
				<span class="text-[0.8125rem] text-ink-muted">{{ s.spec }}</span>
			</span>
			<span class="min-w-0 break-words text-balance" :class="s.cls">{{ s.sample }}</span>
		</div>
	</div>
</template>
