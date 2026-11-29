<script setup lang="ts">
import { useData } from 'vitepress';
import { computed, onMounted, ref } from 'vue';
import { contrast } from '../../../contrast.ts';
import { type ColorToken, color, cssVar } from '../../../tokens.ts';

// Every colour token, drawn in the current theme. Switch the theme to see the other set.
const { isDark } = useData();
// The server renders the light set; the browser switches after hydrating, so the two renders match.
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const mode = computed(() => (mounted.value && isDark.value ? 'dark' : 'light'));

const GROUPS: { title: string; note: string; tokens: { token: ColorToken; name: string; on?: ColorToken }[] }[] = [
	{
		title: 'Surfaces',
		note: 'The page, panels that sit on it, wells sunk into it, and code.',
		tokens: [
			{ token: 'surface', name: 'Page' },
			{ token: 'surfaceRaised', name: 'Raised' },
			{ token: 'surfaceSunken', name: 'Sunken' },
			{ token: 'code', name: 'Code' },
		],
	},
	{
		title: 'Ink and lines',
		note: 'Text in three strengths, and the lines between things.',
		tokens: [
			{ token: 'ink', name: 'Ink', on: 'surface' },
			{ token: 'inkMuted', name: 'Muted', on: 'surface' },
			{ token: 'inkTertiary', name: 'Tertiary' },
			{ token: 'line', name: 'Line' },
			{ token: 'lineStrong', name: 'Strong line' },
			{ token: 'fill', name: 'Fill' },
		],
	},
	{
		title: 'Collection and LazyCollection',
		note: 'The accent marks an eager Collection, the complement a LazyCollection. Each has a soft fill and an ink to write on it.',
		tokens: [
			{ token: 'accent', name: 'Accent' },
			{ token: 'accentSoft', name: 'Accent soft' },
			{ token: 'accentInk', name: 'Accent ink', on: 'accentSoft' },
			{ token: 'complement', name: 'Complement' },
			{ token: 'complementSoft', name: 'Complement soft' },
			{ token: 'complementInk', name: 'Complement ink', on: 'complementSoft' },
		],
	},
	{
		title: 'Tones',
		note: 'The only colours that say something about data: faster, slower, failing.',
		tokens: [
			{ token: 'positive', name: 'Positive' },
			{ token: 'positiveInk', name: 'Positive ink', on: 'positiveSoft' },
			{ token: 'caution', name: 'Caution' },
			{ token: 'cautionInk', name: 'Caution ink', on: 'cautionSoft' },
			{ token: 'negative', name: 'Negative' },
			{ token: 'negativeInk', name: 'Negative ink', on: 'negativeSoft' },
		],
	},
	{
		title: 'Syntax',
		note: 'Code in the static blocks, the editor and printed results.',
		tokens: [
			{ token: 'synKeyword', name: 'Keyword', on: 'code' },
			{ token: 'synFunction', name: 'Function', on: 'code' },
			{ token: 'synString', name: 'String', on: 'code' },
			{ token: 'synNumber', name: 'Number', on: 'code' },
			{ token: 'synType', name: 'Type', on: 'code' },
			{ token: 'synComment', name: 'Comment', on: 'code' },
			{ token: 'synOutput', name: 'Output', on: 'code' },
		],
	},
];

const ratio = (token: ColorToken, on: ColorToken) => contrast(token, on, mode.value).toFixed(1);
</script>

<template>
	<div class="ct-wide flex flex-col gap-4">
		<section v-for="group in GROUPS" :key="group.title" class="ct-panel p-5 sm:p-6">
			<h3 class="m-0 font-display text-[1.125rem] font-bold tracking-[-0.01em]">{{ group.title }}</h3>
			<p class="m-0 mt-1 text-[0.9375rem] text-ink-muted max-w-[40rem]">{{ group.note }}</p>
			<ul class="list-none m-0 mt-5 p-0 grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
				<li v-for="c in group.tokens" :key="c.token" class="flex items-center gap-3 min-w-0">
					<span
						class="size-10 flex-none rounded-[var(--ct-radius-sm)] shadow-[inset_0_0_0_1px_var(--ct-line)]"
						:style="{ background: `var(${cssVar(c.token)})` }"
						aria-hidden="true"
					/>
					<span class="flex flex-col min-w-0 leading-tight">
						<span class="text-[0.9375rem] font-semibold">{{ c.name }}</span>
						<code class="text-[0.75rem] text-ink-muted truncate">{{ cssVar(c.token) }}</code>
						<span class="text-[0.75rem] text-ink-tertiary tabular-nums">
							{{ color[c.token][mode] }}<template v-if="c.on"> · {{ ratio(c.token, c.on) }}:1</template>
						</span>
					</span>
				</li>
			</ul>
		</section>
	</div>
</template>
