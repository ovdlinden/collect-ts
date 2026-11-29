<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import results from '../../data/benchmark-results.json';
import Rail from './Rail.vue';

/**
 * Taking a few items from a big collection, eager and lazy. The rails show how
 * many items reach each step; the numbers below are runs per second from the
 * benchmark data, on a log scale since the two differ by orders of magnitude.
 *
 * When the panel comes into view the counts run once, the way each chain does
 * its work: the eager chain finishes one step over every item before it starts
 * the next, the lazy chain moves each item through every step at once and
 * stops at ten. Reduced motion shows the final counts.
 */
interface Lazy {
	name: string;
	collectionEager: { ops: string; hz: number };
	lazyCollection: { ops: string; hz: number };
}

const run = ((results as unknown as { lazy?: Lazy[] }).lazy ?? []).find((r) => r.name.startsWith('Early exit'));
const times = run ? Math.round(run.lazyCollection.hz / run.collectionEager.hz) : 0;
const width = (hz: number) => (run ? (Math.log10(hz) / Math.log10(run.lazyCollection.hz)) * 100 : 0);

/** Example counts: 1,000,000 users, 41% of them active. */
const EAGER = [
	{ code: 'collect(users)', count: 1_000_000 },
	{ code: ".where('active', true)", count: 412_008 },
	{ code: ".pluck('email')", count: 412_008 },
	{ code: '.take(10)', count: 10 },
];
const LAZY = [
	{ code: 'collect(users).lazy()', count: 24 },
	{ code: ".where('active', true)", count: 10 },
	{ code: ".pluck('email')", count: 10 },
	{ code: '.take(10)', count: 10 },
];

const fmt = (n: number) => Math.round(n).toLocaleString('en');
const eager = ref(EAGER.map((s) => ({ code: s.code, count: fmt(s.count) })));
const lazy = ref(LAZY.map((s) => ({ code: s.code, count: fmt(s.count) })));

const root = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;
let frame = 0;

/** Strong ease-out, the same curve as --ease-out. */
const ease = (t: number) => 1 - (1 - t) ** 4;

function animate() {
	// Eager: one step after another, each over every item it gets.
	const durations = [900, 700, 700, 160];
	const starts = durations.map((_, i) => durations.slice(0, i).reduce((a, b) => a + b + 80, 0));
	// Lazy: every step at once, done when the tenth item is through.
	const lazyDuration = 520;
	const begin = performance.now();
	const tick = (now: number) => {
		const t = now - begin;
		eager.value = EAGER.map((s, i) => {
			const p = Math.min(1, Math.max(0, (t - starts[i]) / durations[i]));
			return { code: s.code, count: p ? fmt(s.count * ease(p)) : '0' };
		});
		const q = ease(Math.min(1, t / lazyDuration));
		lazy.value = LAZY.map((s) => ({ code: s.code, count: fmt(s.count * q) }));
		if (t < starts[3] + durations[3]) frame = requestAnimationFrame(tick);
	};
	frame = requestAnimationFrame(tick);
}

const settle = () => {
	cancelAnimationFrame(frame);
	eager.value = EAGER.map((s) => ({ code: s.code, count: fmt(s.count) }));
	lazy.value = LAZY.map((s) => ({ code: s.code, count: fmt(s.count) }));
};

onMounted(() => {
	// Printed, the counts are final whether or not the panel ran.
	addEventListener('beforeprint', settle);
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || !root.value) return;
	// Only a panel still below the fold runs; one already in view keeps its counts.
	if (root.value.getBoundingClientRect().top < innerHeight) return;
	eager.value = EAGER.map((s) => ({ code: s.code, count: '0' }));
	lazy.value = LAZY.map((s) => ({ code: s.code, count: '0' }));
	observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			observer?.disconnect();
			animate();
		},
		{ threshold: 0.5 },
	);
	if (root.value) observer.observe(root.value);
});
onBeforeUnmount(() => {
	removeEventListener('beforeprint', settle);
	observer?.disconnect();
	cancelAnimationFrame(frame);
});
</script>

<template>
	<figure ref="root" class="ct-readout ct-wide ct-panel m-0 p-6 flex flex-col gap-7">
		<figcaption class="text-[0.9375rem] font-semibold">Take 10 items from 1,000,000</figcaption>

		<div class="ct-readout-rails grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-7">
			<Rail :steps="eager" mode="eager" title="builds every step first" />
			<Rail :steps="lazy" mode="lazy" title="stops at ten" />
		</div>
		<p class="-mt-4 m-0 text-[0.8125rem] text-ink-muted">Items reaching each step. Example counts, for 1,000,000 users of whom 41% are active.</p>

		<template v-if="run">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div class="rounded-[var(--ct-radius-md)] bg-complement-soft p-5">
					<span class="block font-display text-[2.5rem] font-bold leading-none tracking-[-0.015em] tabular-nums text-complement-ink [text-box:trim-both_cap_alphabetic]">{{ run.lazyCollection.ops }}/s</span>
					<span class="mt-3 block text-[0.9375rem] text-ink"><code class="font-mono text-[0.875em]">.lazy()</code> stops once it has ten</span>
				</div>
				<div class="rounded-[var(--ct-radius-md)] bg-accent-soft p-5">
					<span class="block font-display text-[2.5rem] font-bold leading-none tracking-[-0.015em] tabular-nums text-accent-ink [text-box:trim-both_cap_alphabetic]">{{ run.collectionEager.ops }}/s</span>
					<span class="mt-3 block text-[0.9375rem] text-ink">An eager chain builds every step first</span>
				</div>
			</div>
			<div class="flex flex-col gap-2" role="img" :aria-label="`Lazy runs ${times.toLocaleString('en')} times as often as eager`">
				<div class="ct-bar"><span class="text-ink-muted">lazy</span><span class="ct-bar-track"><span class="ct-bar-fill bg-complement" :style="{ width: `${width(run.lazyCollection.hz)}%` }" /></span></div>
				<div class="ct-bar"><span class="text-ink-muted">eager</span><span class="ct-bar-track"><span class="ct-bar-fill bg-accent" :style="{ width: `${width(run.collectionEager.hz)}%` }" /></span></div>
			</div>
			<p class="m-0 text-[0.8125rem] text-ink-muted">Runs per second in the benchmarks, log scale. Lazy ran {{ times.toLocaleString('en') }} times as often.</p>
		</template>
	</figure>
</template>

<style scoped>
.ct-readout-rails :deep(.ct-chain-count) {
	min-width: 5.5rem;
	text-align: right;
}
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
	corner-shape: round;
	background: var(--ct-fill);
	overflow: hidden;
}
.ct-bar-fill {
	display: block;
	height: 100%;
	border-radius: inherit;
	corner-shape: round;
}
</style>
