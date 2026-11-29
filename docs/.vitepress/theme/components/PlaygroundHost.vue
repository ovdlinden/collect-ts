<script setup lang="ts">
import { useRoute } from 'vitepress';
import { defineAsyncComponent, onBeforeUnmount, onMounted, shallowReactive, watch } from 'vue';

/**
 * Upgrades the page's static code blocks into live ones, one at a time and
 * only when asked. Every live block is plain HTML (plugins/markdown-playground.ts),
 * so a page with dozens of them costs nothing until you click one: then this
 * mounts the editor part (PlaygroundLive.vue) inside that block, through a
 * teleport, so it still shares the one Monaco editor the theme provides.
 *
 * One listener on the document handles every block, on every page.
 */
const PlaygroundLive = defineAsyncComponent(() => import('./PlaygroundLive.vue'));

interface Block {
	id: number;
	el: HTMLElement;
	code: string;
	expected: string;
	html: string;
}

const blocks = shallowReactive<Block[]>([]);
let next = 0;

function onClick(event: MouseEvent) {
	if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element)) return;
	const el = event.target.closest<HTMLElement>('.playground-block[data-playground]');
	if (!el || el.classList.contains('is-live')) return;
	// The copy button stays a copy button; the Edit button is the keyboard's way in.
	const button = event.target.closest('button');
	if (button && !button.classList.contains('playground-hint')) return;
	// Selecting text in a block is reading it, not editing it.
	if (!button && getSelection()?.type === 'Range') return;

	blocks.push({
		id: next++,
		el,
		code: el.dataset.code ?? '',
		expected: el.dataset.expected ?? '',
		html: el.querySelector('.playground-code')?.innerHTML ?? '',
	});
}

// A new page brings new blocks; the old page's live ones go with it.
const route = useRoute();
watch(
	() => route.path,
	() => blocks.splice(0),
);

onMounted(() => document.addEventListener('click', onClick));
onBeforeUnmount(() => document.removeEventListener('click', onClick));
</script>

<template>
	<Teleport v-for="block in blocks" :key="block.id" :to="block.el">
		<PlaygroundLive :el="block.el" :code="block.code" :expected="block.expected" :html="block.html" />
	</Teleport>
</template>
