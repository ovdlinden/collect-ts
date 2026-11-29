<script setup lang="ts">
import results from '../../data/benchmark-results.json';

/**
 * Taking a few items from a big collection: how many runs per second a lazy
 * and an eager chain manage, from the benchmark data. The bars use a log
 * scale, since the two differ by orders of magnitude.
 */
interface Lazy {
	name: string;
	collectionEager: { ops: string; hz: number };
	lazyCollection: { ops: string; hz: number };
}

const run = ((results as unknown as { lazy?: Lazy[] }).lazy ?? []).find((r) => r.name.startsWith('Early exit'));
const times = run ? Math.round(run.lazyCollection.hz / run.collectionEager.hz) : 0;
const width = (hz: number) => (run ? (Math.log10(hz) / Math.log10(run.lazyCollection.hz)) * 100 : 0);
</script>

<template>
	<figure v-if="run" class="ct-readout ct-wide ct-panel p-6 flex flex-col gap-6">
		<figcaption class="text-[0.9375rem] font-semibold">Take 10 items from 1,000,000</figcaption>
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div class="rounded-[var(--ct-radius-md)] bg-complement-soft p-5">
				<span class="block font-display text-[2.5rem] font-bold leading-none tracking-[-0.04em] tabular-nums text-complement-ink">{{ run.lazyCollection.ops }}/s</span>
				<span class="mt-2 block text-[0.9375rem] text-ink"><code class="font-mono text-[0.875em]">.lazy()</code> stops once it has ten</span>
			</div>
			<div class="rounded-[var(--ct-radius-md)] bg-accent-soft p-5">
				<span class="block font-display text-[2.5rem] font-bold leading-none tracking-[-0.04em] tabular-nums text-accent-ink">{{ run.collectionEager.ops }}/s</span>
				<span class="mt-2 block text-[0.9375rem] text-ink">An eager chain builds every step first</span>
			</div>
		</div>
		<div class="flex flex-col gap-2" role="img" :aria-label="`Lazy runs ${times.toLocaleString('en')} times as often as eager`">
			<div class="ct-bar"><span class="text-ink-muted">lazy</span><span class="ct-bar-track"><span class="ct-bar-fill bg-complement" :style="{ width: `${width(run.lazyCollection.hz)}%` }" /></span></div>
			<div class="ct-bar"><span class="text-ink-muted">eager</span><span class="ct-bar-track"><span class="ct-bar-fill bg-accent" :style="{ width: `${width(run.collectionEager.hz)}%` }" /></span></div>
		</div>
		<p class="m-0 text-[0.8125rem] text-ink-muted">Runs per second, log scale. Lazy ran {{ times.toLocaleString('en') }} times as often.</p>
	</figure>
</template>

<style scoped>
.ct-bar {
	display: grid;
	grid-template-columns: 3.5rem minmax(0, 1fr);
	gap: 0.75rem;
	align-items: center;
	font-size: 0.8125rem;
}
.ct-bar-track {
	height: 0.625rem;
	border-radius: 999px;
	background: var(--ct-fill);
	overflow: hidden;
}
.ct-bar-fill {
	display: block;
	height: 100%;
	border-radius: inherit;
}
</style>
