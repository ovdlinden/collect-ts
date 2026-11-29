<script setup lang="ts">
/**
 * The Relay signature: a chain drawn as stops on a rail, with how many items
 * reach each stop. `eager` is a Collection (accent), `lazy` a LazyCollection
 * (complement). Counts are whatever the page says; mark made-up ones with `note`.
 */
interface Step {
	code: string;
	count?: string;
}

const props = withDefaults(defineProps<{ steps: Step[] | string; mode?: 'eager' | 'lazy'; title?: string; note?: string }>(), {
	mode: 'eager',
});

const list = (): Step[] => (typeof props.steps === 'string' ? JSON.parse(props.steps) : props.steps);
</script>

<template>
	<figure class="ct-rail-fig m-0" :class="`is-${mode}`">
		<figcaption v-if="title" class="mb-2 flex items-center gap-2.5 text-[0.9375rem] font-semibold text-ink">
			<span class="ct-rail-chip">{{ mode === 'lazy' ? 'LazyCollection' : 'Collection' }}</span>
			<span>{{ title }}</span>
		</figcaption>
		<ol class="ct-chain list-none m-0 p-0">
			<li v-for="(step, i) in list()" :key="i" class="ct-chain-stop">
				<code class="min-w-0 p-0 bg-transparent rounded-none font-mono text-[0.875rem] text-ink [overflow-wrap:anywhere]">{{ step.code }}</code>
				<span v-if="step.count" class="ct-chain-count">{{ step.count }}</span>
			</li>
		</ol>
		<p v-if="note" class="mt-2 ml-7 text-[0.8125rem] text-ink-muted">{{ note }}</p>
	</figure>
</template>

<style scoped>
.ct-rail-fig {
	--stop: var(--ct-accent);
	--stop-soft: var(--ct-accent-soft);
	--stop-ink: var(--ct-accent-ink);
}
.ct-rail-fig.is-lazy {
	--stop: var(--ct-complement);
	--stop-soft: var(--ct-complement-soft);
	--stop-ink: var(--ct-complement-ink);
}
.ct-rail-chip {
	display: inline-flex;
	align-items: center;
	height: 1.5rem;
	padding: 0 0.625rem;
	border-radius: 999px;
	corner-shape: round;
	font-size: 0.8125rem;
	background: var(--stop-soft);
	color: var(--stop-ink);
}
.ct-chain {
	position: relative;
}
.ct-chain::before {
	content: '';
	position: absolute;
	left: 0.5rem;
	top: 1.125rem;
	bottom: 1.125rem;
	width: 2px;
	margin-left: -1px;
	background: var(--ct-line-strong);
}
.ct-chain-stop {
	position: relative;
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	align-items: center;
	gap: 0.75rem;
	padding: 0.5rem 0 0.5rem 1.75rem;
}
.ct-chain-stop::before {
	content: '';
	position: absolute;
	left: 0;
	top: 50%;
	width: 1rem;
	height: 1rem;
	margin-top: -0.5rem;
	border-radius: 50%;
	corner-shape: round;
	background: var(--ct-surface-raised);
	box-shadow: inset 0 0 0 2px var(--stop);
}
.ct-chain-stop:last-child::before {
	background: var(--stop);
}
@media (forced-colors: active) {
	.ct-chain-stop::before {
		forced-color-adjust: none;
		background: Canvas;
		box-shadow: inset 0 0 0 2px CanvasText;
	}
	.ct-chain-stop:last-child::before {
		background: Highlight;
	}
}
.ct-chain-count {
	padding: 0.125rem 0.5625rem;
	border-radius: 999px;
	corner-shape: round;
	font-size: 0.8125rem;
	font-weight: 650;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
	background: var(--stop-soft);
	color: var(--stop-ink);
}
</style>
