<script setup lang="ts">
import { withBase } from 'vitepress';
import { computed, ref } from 'vue';
import methods from '../data/methods.json';

/**
 * Every documented method, A to Z, with what it does, so you can pick the
 * right one without opening each. Type to narrow the list by name or by what
 * a method does; pick a category to see only those.
 */
const CATEGORIES = ['creating', 'finding', 'filtering', 'transforming', 'grouping', 'aggregating', 'sorting', 'combining', 'checking'];

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The first sentence of a description, with `code` kept and **bold** dropped. */
function summary(description: string): string {
	const flat = description.replace(/\s*\n\s*/g, ' ').trim();
	const end = flat.search(/[.:](\s|$)/);
	const sentence = (end < 0 ? flat : flat.slice(0, end + 1)).replace(/:$/, '.');
	return escapeHtml(sentence.replace(/\*\*([^*]+)\*\*/g, '$1')).replace(/`([^`]+)`/g, '<code>$1</code>');
}

const all = [...methods]
	.sort((a, b) => a.name.localeCompare(b.name))
	.map((m) => ({
		name: m.name,
		category: m.category,
		summary: summary(m.description),
		text: `${m.name} ${m.description}`.toLowerCase(),
		href: withBase(`/reference/${m.category}#${m.name.toLowerCase()}`),
	}));

const query = ref('');
const category = ref<string | null>(null);

const visible = computed(() => {
	const q = query.value.trim().toLowerCase();
	return all.filter((m) => (!category.value || m.category === category.value) && (!q || m.text.includes(q)));
});

// The visible methods under their first letter.
const groups = computed(() =>
	Object.entries(Object.groupBy(visible.value, (m) => m.name[0].toUpperCase())).map(([letter, items]) => ({ letter, items: items ?? [] })),
);

const title = (c: string) => c[0].toUpperCase() + c.slice(1);
</script>

<template>
	<div class="ct-finder ct-wide">
		<label class="ct-finder-search">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg>
			<span class="sr-only">Filter methods</span>
			<input id="ct-method-filter" v-model="query" type="search" :placeholder="`Filter ${all.length} methods by name or what they do`" autocomplete="off" spellcheck="false" />
			<span v-if="query || category" class="ct-finder-count" aria-live="polite">{{ visible.length }}</span>
		</label>

		<div class="ct-finder-cats" role="radiogroup" aria-label="Category">
			<button type="button" role="radio" :aria-checked="category === null" @click="category = null">All</button>
			<button v-for="c in CATEGORIES" :key="c" type="button" role="radio" :aria-checked="category === c" @click="category = category === c ? null : c">
				{{ title(c) }}
			</button>
		</div>

		<p v-if="!visible.length" class="ct-finder-empty">No method matches “{{ query }}”. Search (⌘K) also looks through the guides.</p>

		<section v-for="g in groups" :key="g.letter" class="ct-finder-group" :aria-label="`Methods starting with ${g.letter}`">
			<h3 class="ct-finder-letter" data-toc-ignore>{{ g.letter }}</h3>
			<ul class="ct-finder-list">
				<li v-for="m in g.items" :key="m.name">
					<a :href="m.href" class="ct-finder-entry" :title="`${m.name}, in ${title(m.category)}`">
						<code class="ct-finder-name">{{ m.name }}</code>
						<!-- eslint-disable-next-line vue/no-v-html -- escaped above, only `code` is kept -->
						<span class="ct-finder-summary" v-html="m.summary" />
					</a>
				</li>
			</ul>
		</section>
	</div>
</template>

<style scoped>
/*
 * Each method is one block: its name, and under it what it does. Name and
 * summary sit close and the blocks sit apart, so each reads as one thing.
 * No per-row category: the chips above do that job.
 */
.ct-finder-search {
	display: flex;
	align-items: center;
	gap: 0.625rem;
	height: 2.5rem;
	padding: 0 0.875rem;
	border-radius: var(--ct-radius-md);
	background: var(--ct-surface-raised);
	box-shadow: inset 0 0 0 1px var(--ct-line);
	color: var(--ct-ink-tertiary);
	transition: box-shadow var(--ct-motion-quick);
}
.ct-finder-search:focus-within {
	box-shadow: inset 0 0 0 1.5px var(--ct-accent);
}
.ct-finder-search svg {
	flex: none;
	width: 0.9375rem;
	height: 0.9375rem;
}
.ct-finder-search input {
	flex: 1;
	min-width: 0;
	border: 0;
	outline: none;
	background: transparent;
	font: inherit;
	font-size: 0.9375rem;
	color: var(--ct-ink);
}
.ct-finder-search input::placeholder {
	color: var(--ct-ink-tertiary);
}
.ct-finder-search input::-webkit-search-cancel-button {
	display: none;
}
.ct-finder-count {
	font-size: 0.8125rem;
	font-variant-numeric: tabular-nums;
	color: var(--ct-ink-muted);
}

.ct-finder-cats {
	display: flex;
	gap: 0.25rem;
	margin-top: 0.75rem;
	overflow-x: auto;
	scrollbar-width: none;
}
.ct-finder-cats::-webkit-scrollbar {
	display: none;
}
.ct-finder-cats button {
	flex: none;
	height: 1.75rem;
	padding: 0 0.625rem;
	border-radius: 999px;
	corner-shape: round;
	font-size: 0.8125rem;
	font-weight: 500;
	color: var(--ct-ink-muted);
	transition: color var(--ct-motion-quick), background-color var(--ct-motion-quick);
}
.ct-finder-cats button:hover {
	color: var(--ct-ink);
	background: var(--ct-fill);
}
.ct-finder-cats button[aria-checked='true'] {
	color: var(--ct-ink);
	font-weight: 600;
	background: var(--ct-fill-strong);
}

.ct-finder-empty {
	margin-top: 2rem;
	font-size: 0.9375rem;
	color: var(--ct-ink-muted);
}

.ct-finder-group {
	margin-top: 2rem;
}
.ct-finder-letter {
	display: flex;
	align-items: center;
	gap: 0.75rem;
	margin: 0 0 0.5rem !important;
	font-family: var(--font-display);
	font-size: 0.9375rem !important;
	font-weight: 700;
	letter-spacing: 0;
	color: var(--ct-ink-muted);
}
.ct-finder-letter::after {
	content: '';
	flex: 1;
	height: 1px;
	background: var(--ct-line);
}
.ct-finder-list {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 0.125rem 1rem;
	margin: 0;
	padding: 0;
	list-style: none;
}
.ct-finder-list li {
	margin: 0 !important;
	min-width: 0;
}
.ct-finder-entry {
	display: flex;
	flex-direction: column;
	gap: 0.125rem;
	padding: 0.5rem 0.625rem;
	margin: 0 -0.625rem;
	border-radius: var(--ct-radius-sm);
	text-decoration: none !important;
	color: inherit;
	transition: background-color var(--ct-motion-quick);
}
.ct-finder-entry:hover {
	background: var(--ct-fill);
}
.ct-finder-name {
	padding: 0 !important;
	background: transparent !important;
	font-size: 0.9375rem !important;
	font-weight: 500;
	line-height: 1.4;
	color: var(--ct-ink);
}
.ct-finder-entry:hover .ct-finder-name {
	color: var(--ct-accent-ink);
}
.ct-finder-summary {
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	font-size: 0.875rem;
	line-height: 1.45;
	color: var(--ct-ink-muted);
}
.ct-finder-summary :deep(code) {
	font-size: 0.86em;
	padding: 0;
	background: transparent;
	color: var(--ct-ink);
}
@media (max-width: 639px) {
	.ct-finder-list {
		grid-template-columns: minmax(0, 1fr);
	}
}
</style>
