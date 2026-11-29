<script setup lang="ts">
// The 4px spacing scale, and the three corner radii picked by role.
const SPACE = [1, 2, 3, 4, 6, 8, 12, 16];
const RADII = [
	{ token: '--ct-radius-sm', name: 'Small', use: 'Chips, inputs, swatches' },
	{ token: '--ct-radius-md', name: 'Medium', use: 'Code blocks, callouts' },
	{ token: '--ct-radius-lg', name: 'Large', use: 'Panels and cards' },
];
</script>

<template>
	<div class="ct-wide grid grid-cols-1 md:grid-cols-2 gap-4">
		<section class="ct-panel p-5 sm:p-6">
			<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.01em]">Space</h3>
			<ul class="list-none m-0 mt-5 p-0 flex flex-col gap-2.5">
				<li v-for="n in SPACE" :key="n" class="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3">
					<code class="text-[0.8125rem] text-ink-muted">--ct-space-{{ n }}</code>
					<span class="flex items-center gap-3">
						<span class="h-3 rounded-sm bg-accent" :style="{ width: `var(--ct-space-${n})` }" />
						<span class="text-[0.8125rem] tabular-nums text-ink-muted">{{ n * 4 }}px</span>
					</span>
				</li>
			</ul>
		</section>
		<section class="ct-panel p-5 sm:p-6">
			<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.01em]">Corners</h3>
			<ul class="list-none m-0 mt-5 p-0 flex flex-col gap-4">
				<li v-for="r in RADII" :key="r.token" class="flex items-center gap-4">
					<span class="size-14 flex-none bg-surface-sunken shadow-[inset_0_0_0_1px_var(--ct-line-strong)]" :style="{ borderRadius: `var(${r.token})` }" />
					<span class="flex flex-col">
						<span class="text-[0.9375rem] font-semibold">{{ r.name }}</span>
						<span class="text-[0.875rem] text-ink-muted">{{ r.use }}</span>
						<code class="text-[0.75rem] text-ink-muted">{{ r.token }}</code>
					</span>
				</li>
				<li class="flex items-center gap-4">
					<span class="size-14 flex-none grid p-2 bg-surface-sunken shadow-[inset_0_0_0_1px_var(--ct-line-strong)] rounded-[var(--ct-radius-lg)] [--ct-outer:var(--ct-radius-lg)] [--ct-inset:0.5rem]">
						<span class="ct-concentric bg-accent-soft shadow-[inset_0_0_0_1px_var(--ct-accent)]" />
					</span>
					<span class="flex flex-col">
						<span class="text-[0.9375rem] font-semibold">Inside another shape</span>
						<span class="text-[0.875rem] text-ink-muted">The outer radius minus the inset, so both curves share a center</span>
						<code class="text-[0.75rem] text-ink-muted">ct-concentric</code>
					</span>
				</li>
			</ul>
		</section>
	</div>
</template>
