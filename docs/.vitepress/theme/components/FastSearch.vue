<script setup lang="ts">
import type MiniSearch from 'minisearch';
import { useData, useRoute, useRouter } from 'vitepress';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';

/**
 * Search, the way Spotlight does it: a top hit, then methods with their
 * signatures, then guides. Before you type it offers the pages you visited
 * last and the methods most people look for.
 *
 * You search constantly, so the dialog opens and closes without animation.
 * It is a modal <dialog> in the page from the start: the header's button opens
 * it through a command invoker, before scripts load, and ⌘K, Ctrl K or / open
 * it from anywhere. The index loads the first time it opens.
 */
interface Entry {
	id: string;
	title: string;
	titles: string[];
	text: string;
	signature?: string;
}

interface Item {
	key: string;
	href: string;
	kind: 'method' | 'guide';
	/** Highlighted HTML */
	title: string;
	params?: string;
	returns?: string;
	where: string;
	/** Highlighted HTML */
	snippet?: string;
}

interface Section {
	label: string;
	items: Item[];
}

const FIELDS = ['title', 'text', 'signature', 'aliases'];
const BOOST = { title: 3, signature: 2, aliases: 1.5, text: 1 };
const SUGGESTED = ['map', 'filter', 'where', 'pluck', 'groupBy', 'sortBy', 'sum', 'first'];
const RECENT_KEY = 'collect-ts-recent';

const dialog = ref<HTMLDialogElement>();
const input = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
const query = ref('');
const selected = ref(0);
const index = shallowRef<MiniSearch<Entry> | null>(null);
// collect-ts groups the results; it loads with the index, so pages that never search don't download it.
const lib = shallowRef<typeof import('../../../../src/index') | null>(null);
const loading = ref(false);
const announce = ref('');
const recent = ref<{ href: string; title: string; where: string }[]>([]);

const router = useRouter();
const route = useRoute();
const { page } = useData();

let loader: Promise<void> | undefined;
function ensureIndex() {
	loader ??= (async () => {
		loading.value = true;
		try {
			const [{ default: Search }, { default: data }, collectTs] = await Promise.all([
				import('minisearch'),
				import('../data/search-index.json'),
				import('../../../../src/index'),
			]);
			lib.value = collectTs;
			index.value = Search.loadJS<Entry>(data as never, {
				idField: '_id',
				fields: FIELDS,
				storeFields: ['id', 'title', 'titles', 'text', 'signature'],
				searchOptions: { boost: BOOST, prefix: true, fuzzy: 0.2 },
			});
		} catch {
			console.warn('The search index did not load');
		} finally {
			loading.value = false;
		}
	})();
	return loader;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function highlight(text: string, terms: string[]): string {
	const usable = terms.filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
	if (usable.length === 0) return escape(text);
	return text
		.split(new RegExp(`(${usable.join('|')})`, 'gi'))
		.map((part, i) => (i % 2 ? `<mark>${escape(part)}</mark>` : escape(part)))
		.join('');
}

/** Plain text for a one-line preview: markdown's code marks go. */
const plain = (text: string) => text.replace(/`/g, '').replace(/\s+/g, ' ').trim();

function snippet(text: string, terms: string[]): string {
	const clean = plain(text);
	const lower = clean.toLowerCase();
	const at = Math.max(0, ...terms.map((t) => lower.indexOf(t.toLowerCase())).filter((i) => i >= 0).slice(0, 1));
	const start = Math.max(0, at - 40);
	const cut = clean.slice(start, start + 140);
	return highlight(`${start > 0 ? '…' : ''}${cut}${start + 140 < clean.length ? '…' : ''}`, terms);
}

/** The first sentence, for a method's one-line description. */
const firstSentence = (text: string) => {
	const flat = plain(text);
	const end = flat.search(/[.:](\s|$)/);
	return end < 0 ? flat : flat.slice(0, end + 1);
};

function toItem(entry: Entry, terms: string[]): Item {
	const method = entry.id.startsWith('/reference/') && entry.signature !== undefined;
	if (!method) {
		return {
			key: entry.id,
			href: entry.id,
			kind: 'guide',
			title: highlight(entry.title, terms),
			where: entry.titles.slice(0, -1).join(' › '),
			snippet: snippet(entry.text, terms),
		};
	}
	const sig = entry.signature ?? '';
	const name = entry.title.replace(/\(\)$/, '');
	const open = sig.indexOf('(');
	const close = sig.lastIndexOf('): ');
	return {
		key: entry.id,
		href: entry.id,
		kind: 'method',
		title: highlight(name, terms),
		params: open < 0 ? '()' : sig.slice(open, close < 0 ? undefined : close + 1),
		returns: close < 0 ? undefined : sig.slice(close + 3),
		where: entry.titles[0] ?? '',
		snippet: highlight(firstSentence(entry.text), terms),
	};
}

const sections = computed<Section[]>(() => {
	const q = query.value.trim();
	if (!index.value || !lib.value) return [];
	if (q.length < 2) {
		const out: Section[] = [];
		if (recent.value.length) {
			out.push({
				label: 'Recent',
				items: recent.value.map((r) => ({ key: `recent:${r.href}`, href: r.href, kind: 'guide', title: escape(r.title), where: r.where })),
			});
		}
		const suggested = SUGGESTED.flatMap((name) => {
			const hit = index.value?.search(name, { fields: ['title'], prefix: false, fuzzy: false }).find((r) => r.title === `${name}()`);
			return hit ? [toItem(hit as unknown as Entry, [])] : [];
		});
		if (suggested.length) out.push({ label: 'Often used', items: suggested });
		return out;
	}
	const terms = q.split(/\s+/);
	const results = index.value.search(q) as unknown as Entry[];
	if (results.length === 0) return [];
	// The best match leads; the rest sort into methods and guides, the way collect-ts would group them.
	const [top, ...rest] = results;
	const groups = lib.value
		.collect(rest.slice(0, 24))
		.groupBy((entry) => (entry.id.startsWith('/reference/') && entry.signature !== undefined ? 'Methods' : 'Guides'))
		.map((group) => group.all())
		.all() as Record<string, Entry[]>;
	return [
		{ label: 'Top hit', items: [toItem(top, terms)] },
		{ label: 'Methods', items: (groups.Methods ?? []).slice(0, 8).map((e) => toItem(e, terms)) },
		{ label: 'Guides', items: (groups.Guides ?? []).slice(0, 6).map((e) => toItem(e, terms)) },
	].filter((s) => s.items.length > 0);
});

const flat = computed(() => sections.value.flatMap((s) => s.items));
const optionId = (i: number) => `ct-search-option-${i}`;
const position = (section: number, item: number) =>
	sections.value.slice(0, section).reduce((n, s) => n + s.items.length, 0) + item;

watch(query, () => {
	selected.value = 0;
});
watch(
	() => flat.value.length,
	(count) => {
		if (query.value.trim().length >= 2) announce.value = count ? `${count} results` : 'No results';
	},
);

function go(item: Item | undefined) {
	if (!item) return;
	dialog.value?.close();
	router.go(item.href);
}

function scrollToSelected() {
	nextTick(() => list.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
}

function onKeydown(e: KeyboardEvent) {
	const count = flat.value.length;
	if (!count) return;
	const to = { ArrowDown: selected.value + 1, ArrowUp: selected.value - 1, PageDown: selected.value + 5, PageUp: selected.value - 5 }[e.key];
	if (to !== undefined) {
		e.preventDefault();
		selected.value = Math.max(0, Math.min(count - 1, to));
		scrollToSelected();
	} else if (e.key === 'Enter' && !e.isComposing) {
		e.preventDefault();
		go(flat.value[selected.value]);
	}
}

/** Runs however the dialog opened: the header's invoker, a shortcut or the fallback. */
function onOpen() {
	ensureIndex();
	selected.value = 0;
	try {
		recent.value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]').filter((r: { href: string }) => r.href !== route.path);
	} catch {
		recent.value = [];
	}
	nextTick(() => {
		input.value?.focus();
		input.value?.select();
	});
}

function open() {
	if (!dialog.value?.open) dialog.value?.showModal();
}

/** Closes on a click outside the panel, where the browser doesn't do it itself (`closedby`). */
function onClick(e: MouseEvent) {
	if (e.target === dialog.value) dialog.value?.close();
}

function onShortcut(e: KeyboardEvent) {
	if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
		e.preventDefault();
		if (dialog.value?.open) dialog.value.close();
		else open();
		return;
	}
	const target = e.target as HTMLElement | null;
	const typing = target?.closest('input, textarea, select, [contenteditable="true"], .monaco-editor');
	if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
		e.preventDefault();
		open();
	}
}

// Pages you visit become the recent list, newest first. In the browser only: the server has no storage.
watch(
	() => route.path,
	(path) => {
		if (import.meta.env.SSR) return;
		const title = page.value.title;
		if (!title || page.value.isNotFound) return;
		try {
			const where = path.startsWith('/reference/') ? 'Reference' : path.startsWith('/coming-from/') ? 'Coming from' : path.startsWith('/guide/') ? 'Guide' : '';
			const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]').filter((r: { href: string }) => r.href !== path);
			localStorage.setItem(RECENT_KEY, JSON.stringify([{ href: path, title, where }, ...list].slice(0, 5)));
		} catch {}
	},
	{ immediate: true },
);

let observer: MutationObserver | undefined;
onMounted(() => {
	// Whatever opened it, the dialog's `open` attribute changes.
	observer = new MutationObserver(() => {
		if (dialog.value?.open) onOpen();
	});
	if (dialog.value) observer.observe(dialog.value, { attributes: true, attributeFilter: ['open'] });
	if (dialog.value?.open) onOpen();
	// Typed before scripts arrived: keep it.
	if (input.value?.value) query.value = input.value.value;
	document.addEventListener('keydown', onShortcut);
	document.addEventListener('open-search', open);
});
onBeforeUnmount(() => {
	observer?.disconnect();
	document.removeEventListener('keydown', onShortcut);
	document.removeEventListener('open-search', open);
});
</script>

<template>
	<dialog
		id="ct-search"
		ref="dialog"
		class="ct-search"
		closedby="any"
		aria-label="Search the docs"
		@click="onClick"
	>
		<div class="ct-search-panel ct-glass flex flex-col overflow-hidden" @keydown="onKeydown">
			<div class="flex flex-none items-center gap-3 px-4 h-14 border-b border-line">
				<svg class="size-5 shrink-0 text-ink-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
					<circle cx="11" cy="11" r="7" />
					<path d="m20 20-3.5-3.5" />
				</svg>
				<input
					ref="input"
					v-model="query"
					type="search"
					placeholder="Search methods and guides"
					class="ct-search-input flex-1 min-w-0 h-full bg-transparent border-0 outline-none text-[1.1875rem] text-ink placeholder:text-ink-tertiary"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					autofocus
					role="combobox"
					aria-label="Search the docs"
					aria-autocomplete="list"
					aria-controls="ct-search-results"
					:aria-expanded="flat.length > 0"
					:aria-activedescendant="flat.length ? optionId(selected) : undefined"
				/>
				<kbd class="hidden sm:inline px-1.5 py-0.5 rounded-md bg-fill font-sans text-[0.75rem] font-medium text-ink-muted" aria-hidden="true">Esc</kbd>
			</div>

			<div aria-live="polite" class="sr-only">{{ announce }}</div>

			<div ref="list" class="ct-search-results overflow-y-auto overscroll-contain" tabindex="0" aria-label="Search results">
				<div id="ct-search-results" role="listbox" aria-label="Results">
					<div v-for="(section, s) in sections" :key="section.label" role="group" :aria-labelledby="`ct-search-group-${s}`" class="py-1.5">
						<p :id="`ct-search-group-${s}`" class="m-0 px-4 pt-2 pb-1 text-[0.75rem] font-semibold text-ink-muted">{{ section.label }}</p>
						<div
							v-for="(item, i) in section.items"
							:id="optionId(position(s, i))"
							:key="item.key"
							role="option"
							:aria-selected="position(s, i) === selected"
							class="ct-search-option mx-1.5 px-2.5 py-2 cursor-pointer"
							@click="go(item)"
							@pointermove="selected = position(s, i)"
						>
							<div class="flex items-baseline gap-3 min-w-0">
								<span class="min-w-0 truncate">
									<span v-if="item.kind === 'method'" class="font-mono text-[0.9375rem]"><span class="ct-search-name font-semibold" v-html="item.title" /><span class="text-ink-muted">{{ item.params }}</span><template v-if="item.returns"><span class="text-ink-tertiary"> → </span><span class="ct-search-type">{{ item.returns }}</span></template></span>
									<span v-else class="ct-search-name text-[0.9375rem] font-medium" v-html="item.title" />
								</span>
								<span v-if="item.where" class="ml-auto shrink-0 text-[0.75rem] text-ink-muted">{{ item.where }}</span>
							</div>
							<p v-if="item.snippet" class="ct-search-snippet m-0 mt-0.5 text-[0.8125rem] leading-snug text-ink-muted line-clamp-1" v-html="item.snippet" />
						</div>
					</div>
				</div>

				<p v-if="loading && !index" class="m-0 px-4 py-8 text-center text-[0.9375rem] text-ink-muted" role="status">Loading the index…</p>
				<p v-else-if="query.trim().length >= 2 && flat.length === 0" class="m-0 px-4 py-8 text-center text-[0.9375rem] text-ink-muted" role="status">
					No results for “{{ query.trim() }}”
				</p>
			</div>

			<div class="hidden sm:flex flex-none flex-wrap items-center gap-4 px-4 py-2.5 border-t border-line text-[0.75rem] text-ink-muted" aria-hidden="true">
				<span><kbd class="ct-search-kbd">↑</kbd><kbd class="ct-search-kbd">↓</kbd> Move</span>
				<span><kbd class="ct-search-kbd">↵</kbd> Open</span>
				<span><kbd class="ct-search-kbd">Esc</kbd> Close</span>
				<span class="ml-auto">Results are grouped with collect-ts</span>
			</div>
		</div>
	</dialog>
</template>

<style scoped>
/* No animation: search is something you open constantly. */
.ct-search {
	width: min(40rem, calc(100vw - 1rem));
	max-width: none;
	max-height: none;
	margin: 12vh auto auto;
	padding: 0;
	border: 0;
	background: transparent;
	overflow: visible;
}
.ct-search::backdrop {
	background: var(--ct-scrim);
}
@media (max-width: 639px) {
	.ct-search {
		margin-top: 0.5rem;
	}
}
.ct-search-panel {
	--ct-outer: var(--ct-radius-lg);
	--ct-inset: 0.375rem;
	max-height: min(36rem, 76vh);
}
.ct-search-results {
	min-height: 0;
	flex: 1;
}
.ct-search-input::-webkit-search-cancel-button {
	display: none;
}
.ct-search-option {
	border-radius: max(0.25rem, calc(var(--ct-outer) - var(--ct-inset)));
}
.ct-search-option[aria-selected='true'] {
	background: var(--ct-accent-soft);
}
.ct-search-option[aria-selected='true'] .ct-search-name {
	color: var(--ct-accent-ink);
}
.ct-search-type {
	color: var(--ct-syn-type);
}
.ct-search-option :deep(mark) {
	background: transparent;
	color: inherit;
	text-decoration: underline;
	text-decoration-color: var(--ct-accent);
	text-decoration-thickness: 2px;
	text-underline-offset: 3px;
}
.ct-search-kbd {
	display: inline-block;
	min-width: 1.25rem;
	margin-right: 0.25rem;
	padding: 0 0.25rem;
	border-radius: 0.25rem;
	background: var(--ct-fill);
	font-family: var(--font-sans);
	text-align: center;
}
@media (pointer: coarse) {
	.ct-search-option {
		min-height: var(--ct-hit);
	}
}
@media (forced-colors: active) {
	.ct-search-option[aria-selected='true'] {
		outline: 2px solid Highlight;
		outline-offset: -2px;
	}
	.ct-search-option :deep(mark) {
		background: Mark;
		color: MarkText;
	}
}
</style>
