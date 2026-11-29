<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { crossfade } from '../../composables/viewTransitions.ts';

/**
 * Light, Dark or Auto, as macOS offers them. Auto follows the system again,
 * which a plain toggle can't give back once you have used it.
 *
 * VitePress keeps the choice in localStorage under its own key and watches it
 * through @vueuse's storage listener; writing the key and announcing it with a
 * `storage` event is how the theme switches without reaching into VitePress.
 */
type Mode = 'light' | 'dark' | 'auto';
const KEY = 'vitepress-theme-appearance';

const modes: { id: Mode; label: string }[] = [
	{ id: 'light', label: 'Light' },
	{ id: 'dark', label: 'Dark' },
	{ id: 'auto', label: 'Auto' },
];

const mode = ref<Mode>('auto');
const menu = ref<HTMLElement>();

function read(): Mode {
	try {
		const saved = localStorage.getItem(KEY);
		return saved === 'light' || saved === 'dark' ? saved : 'auto';
	} catch {
		return 'auto';
	}
}

onMounted(() => {
	mode.value = read();
});

function choose(next: Mode) {
	menu.value?.hidePopover();
	if (next === mode.value) return;
	mode.value = next;
	crossfade(() => {
		try {
			const oldValue = localStorage.getItem(KEY);
			localStorage.setItem(KEY, next);
			dispatchEvent(new StorageEvent('storage', { key: KEY, oldValue, newValue: next, storageArea: localStorage }));
		} catch {}
	});
}

function onToggle(event: Event) {
	if ((event as ToggleEvent).newState !== 'open') return;
	mode.value = read();
	menu.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
}

/** Arrow keys move between the three, the way a menu does. */
function onKeydown(event: KeyboardEvent) {
	const items = Array.from(menu.value?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
	const at = items.indexOf(document.activeElement as HTMLElement);
	const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
	if (to === undefined) return;
	event.preventDefault();
	items[(to + items.length) % items.length]?.focus();
}
</script>

<template>
	<button
		type="button"
		class="ct-hit size-9 grid place-items-center rounded-full text-ink-muted hover:text-ink hover:bg-fill transition-colors [anchor-name:--ct-appearance]"
		popovertarget="ct-appearance"
		aria-haspopup="menu"
		:aria-label="`Appearance: ${modes.find((m) => m.id === mode)?.label}`"
	>
		<svg v-if="mode === 'light'" class="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
			<circle cx="12" cy="12" r="4.5" />
			<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
		</svg>
		<svg v-else-if="mode === 'dark'" class="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
		</svg>
		<svg v-else class="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
		</svg>
	</button>

	<div
		id="ct-appearance"
		ref="menu"
		popover
		role="menu"
		aria-label="Appearance"
		class="ct-menu ct-glass is-end !min-w-40"
		style="position-anchor: --ct-appearance"
		@toggle="onToggle"
		@keydown="onKeydown"
	>
		<button
			v-for="m in modes"
			:key="m.id"
			type="button"
			role="menuitemradio"
			:aria-checked="mode === m.id"
			class="ct-menu-item"
			@click="choose(m.id)"
		>
			<svg v-if="m.id === 'light'" class="ct-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
				<circle cx="12" cy="12" r="4.5" />
				<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
			</svg>
			<svg v-else-if="m.id === 'dark'" class="ct-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
			</svg>
			<svg v-else class="ct-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
				<circle cx="12" cy="12" r="8.5" />
				<path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
			</svg>
			<span>{{ m.label }}</span>
			<span v-if="mode === m.id" class="ct-menu-mark" aria-hidden="true" />
		</button>
	</div>
</template>
