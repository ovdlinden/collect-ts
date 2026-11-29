<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const copied = ref(false)

async function copyMarkdown() {
	const mdPath = route.path.replace(/\.html$/, '').replace(/\/$/, '') || '/index'
	const url = new URL(mdPath + '.md', window.location.origin)

	try {
		const res = await fetch(url)
		if (!res.ok) throw new Error('Failed to fetch')
		const text = await res.text()
		await navigator.clipboard.writeText(text)
		copied.value = true
		setTimeout(() => (copied.value = false), 2000)
	} catch {
		window.open(url, '_blank')
	}
}
</script>

<template>
	<button
		type="button"
		class="ct-hit inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[0.8125rem] font-semibold transition-colors"
		:class="copied ? 'bg-positive-soft text-positive-ink' : 'text-ink-muted shadow-[inset_0_0_0_1px_var(--ct-line)] hover:text-ink hover:shadow-[inset_0_0_0_1px_var(--ct-line-strong)]'"
		title="Copy this page as markdown, for an AI assistant or your notes"
		@click="copyMarkdown"
	>
		<svg v-if="copied" class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="M20 6 9 17l-5-5" />
		</svg>
		<svg v-else class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<rect width="13" height="13" x="9" y="9" rx="2" />
			<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
		</svg>
		<span>{{ copied ? 'Copied' : 'Copy as markdown' }}</span>
	</button>
</template>
