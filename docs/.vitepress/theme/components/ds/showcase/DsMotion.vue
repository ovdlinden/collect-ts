<script setup lang="ts">
import { ref } from 'vue';
import { type MotionToken, motion, settleMs, springPoints } from '../../../tokens.ts';

// The springs from tokens.ts, each drawn as its curve over the time it takes to settle, from the same numbers the CSS uses.
const USES: Record<MotionToken, string> = {
	quick: 'Hover, press, color, a type on hover, every exit',
	smooth: 'Menus, popovers and page crossfades',
	snappy: 'Indicators that slide: the contents marker, the rail stop',
	sheet: 'The menu sheet on small screens',
};

const springs = (Object.keys(motion) as MotionToken[]).map((name) => {
	const points = springPoints(motion[name]);
	// x: progress 0 to 1 across 120; y: value 0 to 1 up 48, with room above for the bounce.
	const path = points.map(([p, v], i) => `${i ? 'L' : 'M'}${(p * 120).toFixed(2)} ${(56 - v * 48).toFixed(2)}`).join(' ');
	return { name, ...motion[name], ms: settleMs(motion[name]), path };
});

const moved = ref(false);
</script>

<template>
	<div class="ct-wide ct-panel p-5 sm:p-6 flex flex-col gap-5">
		<div class="flex items-center justify-between gap-4">
			<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.01em]">Springs</h3>
			<button
				type="button"
				class="ct-hit ct-motion-play h-8 px-3 rounded-full bg-accent-soft text-accent-ink text-[0.8125rem] font-semibold"
				:aria-pressed="moved"
				@click="moved = !moved"
			>{{ moved ? 'Back' : 'Play' }}</button>
		</div>
		<ul class="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
			<li v-for="s in springs" :key="s.name" class="flex flex-col gap-3">
				<div class="flex flex-col gap-0.5">
					<code class="!bg-transparent !p-0 whitespace-nowrap text-[0.875rem] font-semibold">--ct-motion-{{ s.name }}</code>
					<span class="text-[0.8125rem] tabular-nums text-ink-muted">Feels like {{ s.duration * 1000 }}ms, bounce {{ s.bounce }}, settles in {{ s.ms }}ms</span>
				</div>
				<svg viewBox="-2 0 124 60" preserveAspectRatio="none" class="w-full h-16 overflow-visible" aria-hidden="true">
					<path d="M0 56H120M0 8H120" stroke="var(--ct-line)" stroke-width="1" fill="none" vector-effect="non-scaling-stroke" />
					<path :d="s.path" stroke="var(--ct-accent)" stroke-width="2" fill="none" vector-effect="non-scaling-stroke" stroke-linejoin="round" />
				</svg>
				<div class="ct-motion-track" :data-moved="moved || undefined">
					<span class="ct-motion-dot" :style="{ transition: `translate var(--ct-motion-${s.name})` }" />
				</div>
				<p class="m-0 text-[0.875rem] text-ink-muted">{{ USES[s.name] }}</p>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.ct-motion-track {
	position: relative;
	height: 0.75rem;
	border-radius: 999px;
	corner-shape: round;
	background: var(--ct-fill);
}
.ct-motion-dot {
	position: absolute;
	top: 0;
	left: 0;
	width: 0.75rem;
	height: 0.75rem;
	border-radius: 50%;
	corner-shape: round;
	background: var(--ct-accent);
}
.ct-motion-track {
	container-type: inline-size;
}
.ct-motion-track[data-moved] .ct-motion-dot {
	translate: calc(100cqi - 0.75rem) 0;
}
/* Reduce Motion: nothing slides here, so there is nothing to play. */
@media (prefers-reduced-motion: reduce) {
	.ct-motion-play,
	.ct-motion-track {
		display: none;
	}
}
</style>
