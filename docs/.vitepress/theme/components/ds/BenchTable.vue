<script setup lang="ts">
import { computed, ref } from 'vue';
import results from '../../data/benchmark-results.json';
import Tone from './Tone.vue';

/**
 * Runs per second for collect-ts and the plain-array version of the same
 * operation, from `bun run bench:docs`. Slower results are shown as plainly as
 * faster ones: within 10% either way reads as the same.
 */
const props = withDefaults(defineProps<{ size?: '10K' | '100K' | '1M' }>(), { size: '100K' });

const SIZES = ['10K', '100K', '1M'] as const;
type Size = (typeof SIZES)[number];
const size = ref<Size>(props.size);

interface Row {
	name: string;
	native: { ops: string };
	collectTs: { ops: string };
	speedup: string;
}

const CODE: Record<string, { native: string; ours: string }> = {
	sum: { native: 'items.reduce((s, x) => s + x.value, 0)', ours: "collect(items).sum('value')" },
	avg: { native: 'items.reduce(…) / items.length', ours: "collect(items).avg('value')" },
	filter: { native: 'items.filter((x) => x.active)', ours: "collect(items).where('active', true)" },
	pluck: { native: 'items.map((x) => x.value)', ours: "collect(items).pluck('value')" },
	unique: { native: '[...new Set(items.map(…))]', ours: "collect(items).unique('category')" },
	groupBy: { native: 'items.reduce((acc, x) => …, {})', ours: "collect(items).groupBy('category')" },
	find: { native: 'items.find((x) => x.id === 42)', ours: "collect(items).firstWhere('id', 42)" },
	'filter → map → reduce': { native: 'items.filter(…).map(…).reduce(…)', ours: 'collect(items).where(…).pluck(…).sum()' },
};

/** "57.7K" → 57700 */
const parse = (ops: string) => {
	const n = Number.parseFloat(ops);
	return ops.endsWith('M') ? n * 1e6 : ops.endsWith('K') ? n * 1e3 : n;
};

const rows = computed(() =>
	((results as unknown as Record<Size, Row[]>)[size.value] ?? []).map((row) => {
		const native = parse(row.native.ops);
		const ours = parse(row.collectTs.ops);
		const ratio = ours / native;
		const max = Math.max(native, ours);
		return {
			...row,
			code: CODE[row.name],
			nativeWidth: (native / max) * 100,
			oursWidth: (ours / max) * 100,
			ratio,
			tone: ratio >= 1.1 ? ('positive' as const) : ratio <= 0.9 ? ('caution' as const) : ('neutral' as const),
			verdict: ratio >= 1.1 ? `${ratio.toFixed(1)}× faster` : ratio <= 0.9 ? `${ratio.toFixed(1)}× slower` : 'About the same',
		};
	}),
);
</script>

<template>
	<div class="ct-bench ct-wide ct-panel">
		<div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-line">
			<p class="m-0 text-[0.9375rem] font-semibold">Runs per second</p>
			<div class="inline-flex p-0.5 rounded-full bg-fill" role="radiogroup" aria-label="Items per run">
				<button
					v-for="s in SIZES"
					:key="s"
					type="button"
					role="radio"
					:aria-checked="size === s"
					class="ct-hit h-7 px-3 rounded-full text-[0.8125rem] font-semibold tabular-nums transition-colors"
					:class="size === s ? 'bg-surface-raised text-ink shadow-[0_0_0_1px_var(--ct-line)]' : 'text-ink-muted hover:text-ink'"
					@click="size = s"
				>{{ s }} items</button>
			</div>
		</div>
		<ol class="list-none m-0 p-0">
			<li v-for="row in rows" :key="row.name" class="ct-bench-row px-5 py-4 border-b border-line last:border-b-0">
				<div class="min-w-0">
					<p class="m-0 font-mono text-[0.9375rem] font-semibold">{{ row.name }}</p>
					<p v-if="row.code" class="m-0 mt-1 font-mono text-[0.8125rem] text-ink-muted truncate" :title="row.code.ours">{{ row.code.ours }}</p>
				</div>
				<div class="ct-bench-verdict"><Tone :tone="row.tone">{{ row.verdict }}</Tone></div>
				<div class="ct-bench-bars flex flex-col gap-1.5 min-w-0">
					<div class="ct-bar">
						<span class="text-ink-muted">native</span>
						<span class="ct-bar-track"><span class="ct-bar-fill bg-line-strong" :style="{ width: `${row.nativeWidth}%` }" /></span>
						<span class="tabular-nums text-right">{{ row.native.ops }}</span>
					</div>
					<div class="ct-bar">
						<span class="text-ink-muted">collect-ts</span>
						<span class="ct-bar-track"><span class="ct-bar-fill bg-accent" :style="{ width: `${row.oursWidth}%` }" /></span>
						<span class="tabular-nums text-right font-semibold">{{ row.collectTs.ops }}</span>
					</div>
				</div>
			</li>
		</ol>
		<p class="m-0 px-5 py-3 border-t border-line text-[0.8125rem] text-ink-muted">
			Measured with Vitest bench on Node. Regenerate with <code class="font-mono">bun run bench:docs</code>.
		</p>
	</div>
</template>

<style scoped>
/* Name and verdict on one line, the two bars under them at full width. */
.ct-bench-row {
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	gap: 0.75rem 1.5rem;
	align-items: start;
}
.ct-bench-bars {
	grid-column: 1 / -1;
}
.ct-bar {
	display: grid;
	grid-template-columns: 5rem minmax(0, 1fr) 3.75rem;
	gap: 0.625rem;
	align-items: center;
	font-size: 0.8125rem;
}
.ct-bar-track {
	height: 0.5rem;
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
