<script setup lang="ts">
import Card from '../Card.vue';
import CtaLink from '../CtaLink.vue';
import InstallTabs from '../InstallTabs.vue';
import Rail from '../Rail.vue';
import Stat from '../Stat.vue';
import Tone from '../Tone.vue';

// Each component the docs are built from, live, with the directive or tag that makes it.
const eager = [
	{ code: 'collect(orders)', count: '1,200' },
	{ code: ".where('status', 'paid')", count: '840' },
	{ code: ".sum('total')", count: '1' },
];
const lazy = [
	{ code: 'collect(orders).lazy()', count: '3' },
	{ code: ".where('status', 'paid')", count: '2' },
	{ code: '.first()', count: '1' },
];
</script>

<template>
	<div class="ct-wide flex flex-col gap-4">
		<section class="ct-panel p-5 sm:p-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.02em]">Rail</h3>
				<code class="text-[0.8125rem] text-ink-muted">&lt;!-- ct:rail lazy title="…" --&gt;</code>
			</div>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">A chain as stops on a rail, with how many items reach each stop. The filled stop is the result.</p>
			<div class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-8">
				<Rail :steps="eager" mode="eager" title="sums every paid order" />
				<Rail :steps="lazy" mode="lazy" title="stops at the first" note="Example counts." />
			</div>
		</section>

		<section class="ct-panel p-5 sm:p-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.02em]">Tone</h3>
				<code class="text-[0.8125rem] text-ink-muted">&lt;Tone tone="positive"&gt;</code>
			</div>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">A chip whose colour carries meaning. Benchmarks use positive for faster and caution for slower.</p>
			<div class="mt-5 flex flex-wrap gap-2">
				<Tone tone="positive">2.3× faster</Tone>
				<Tone tone="caution">0.7× slower</Tone>
				<Tone tone="negative">Throws</Tone>
				<Tone tone="neutral">About the same</Tone>
				<Tone tone="accent">Collection</Tone>
				<Tone tone="complement">LazyCollection</Tone>
			</div>
		</section>

		<section class="ct-panel p-5 sm:p-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.02em]">Stat</h3>
				<code class="text-[0.8125rem] text-ink-muted">&lt;!-- ct:stats --&gt;</code>
			</div>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">One number and what it counts. Made from a two-column table.</p>
			<div class="mt-5 grid grid-cols-1 min-[480px]:grid-cols-3 gap-6">
				<Stat value="2.8 KB" label="for four methods, tree-shaken and gzipped" />
				<Stat value="173" label="methods, the same as Laravel" />
				<Stat value="0" label="dependencies" tone="complement" />
			</div>
		</section>

		<section class="ct-panel p-5 sm:p-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.02em]">Card</h3>
				<code class="text-[0.8125rem] text-ink-muted">&lt;!-- ct:cards --&gt;</code>
			</div>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">A title and a sentence or two. A link in the title cell links the whole card.</p>
			<div class="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
				<Card href="#card"><template #title>Laravel developers</template>The same method names, the same arguments, the same results.</Card>
				<Card><template #title>Lodash users</template>One chain instead of nested calls, with keys kept.</Card>
			</div>
		</section>

		<section class="ct-panel p-5 sm:p-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.02em]">Install and call to action</h3>
				<code class="text-[0.8125rem] text-ink-muted">&lt;InstallTabs /&gt; · &lt;!-- ct:cta --&gt;</code>
			</div>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">The install command for your package manager, and the one link to follow after a section.</p>
			<div class="mt-5 flex flex-wrap items-end gap-4">
				<InstallTabs />
				<CtaLink href="/guide/quick-start">Read the quick start</CtaLink>
			</div>
		</section>
	</div>
</template>
