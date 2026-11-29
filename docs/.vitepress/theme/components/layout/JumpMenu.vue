<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useHeadings } from '../../composables/headings.ts';

/**
 * Every section of the page in one menu, opened from the page title in the
 * header (PageTitle.vue). It is the contents beside the page for screens too
 * narrow to show them, and a shortcut on the others. The section you are
 * reading is marked and has focus when the menu opens.
 */
const { entries, active } = useHeadings();
const menu = ref<HTMLElement>();
// The list is built the first time the menu opens on a page, so until then following your place on the page doesn't update it.
const opened = ref(false);
watch(entries, () => (opened.value = false));
const onBeforeToggle = (event: Event) => {
	if ((event as ToggleEvent).newState === 'open') opened.value = true;
};
// Topics (h2) over methods (h3) on reference pages; plain sections on guides.
const nested = computed(() => entries.value.some((e) => e.level === 2) && entries.value.some((e) => e.level === 3));

function onToggle(event: Event) {
	if ((event as ToggleEvent).newState !== 'open') return;
	const current = menu.value?.querySelector<HTMLElement>('[aria-current]') ?? menu.value?.querySelector<HTMLElement>('a');
	current?.focus({ preventScroll: true });
	current?.scrollIntoView({ block: 'center' });
}

function onKeydown(event: KeyboardEvent) {
	const items = Array.from(menu.value?.querySelectorAll<HTMLElement>('a') ?? []);
	const at = items.indexOf(document.activeElement as HTMLElement);
	const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
	if (to === undefined) return;
	event.preventDefault();
	items[Math.max(0, Math.min(items.length - 1, to))]?.focus();
}
</script>

<template>
	<div
		id="ct-jump"
		ref="menu"
		popover
		class="ct-menu ct-glass is-start w-[min(22rem,calc(100vw-2rem))]"
		style="position-anchor: --ct-jump"
		@beforetoggle="onBeforeToggle"
		@toggle="onToggle"
		@keydown="onKeydown"
	>
		<nav v-if="opened" aria-label="On this page">
			<p class="ct-menu-label m-0">On this page</p>
			<a
				v-for="entry in entries"
				:key="entry.id"
				:href="`#${entry.id}`"
				class="ct-menu-item"
				:class="{ 'is-nested': nested && entry.level === 3, 'is-group': nested && entry.level === 2, 'is-code': entry.code }"
				:aria-current="entry.id === active ? 'location' : undefined"
				@click="menu?.hidePopover()"
			>
				<span class="min-w-0 truncate">{{ entry.text }}</span>
				<span v-if="entry.id === active" class="ct-menu-mark" aria-hidden="true" />
			</a>
		</nav>
	</div>
</template>
