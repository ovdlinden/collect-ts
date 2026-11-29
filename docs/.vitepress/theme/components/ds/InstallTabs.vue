<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

// The install command for your package manager. The choice is remembered on this device.
const managers = [
	{ id: 'bun', cmd: 'bun add collect-ts' },
	{ id: 'pnpm', cmd: 'pnpm add collect-ts' },
	{ id: 'npm', cmd: 'npm install collect-ts' },
	{ id: 'yarn', cmd: 'yarn add collect-ts' },
	{ id: 'deno', cmd: 'deno add jsr:@ovdlinden/collect-ts' },
] as const;
type Id = (typeof managers)[number]['id'];

const KEY = 'collect-ts-pkg-manager';
const active = ref<Id>('bun');
const copied = ref(false);
const cmd = computed(() => managers.find((m) => m.id === active.value)?.cmd ?? '');

onMounted(() => {
	try {
		const saved = localStorage.getItem(KEY);
		if (managers.some((m) => m.id === saved)) active.value = saved as Id;
	} catch {}
});

function select(id: Id) {
	active.value = id;
	try {
		localStorage.setItem(KEY, id);
	} catch {}
}

async function copy() {
	try {
		await navigator.clipboard.writeText(cmd.value);
		copied.value = true;
		setTimeout(() => (copied.value = false), 1500);
	} catch {}
}
</script>

<template>
	<div class="ct-install [--ct-outer:var(--ct-radius-lg)] [--ct-inset:0.5rem] inline-flex max-w-full flex-col rounded-[var(--ct-radius-lg)] bg-surface-raised shadow-[0_0_0_1px_var(--ct-line)]">
		<div class="ct-install-tabs flex gap-0.5 px-2 pt-1.5 border-b border-line overflow-x-auto overflow-y-hidden" role="tablist" aria-label="Package manager">
			<button
				v-for="m in managers"
				:key="m.id"
				type="button"
				role="tab"
				:aria-selected="active === m.id"
				class="ct-hit relative px-2.5 pt-1 pb-2 text-[0.8125rem] font-medium transition-colors"
				:class="active === m.id ? 'text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded after:bg-accent' : 'text-ink-muted hover:text-ink'"
				@click="select(m.id)"
			>{{ m.id }}</button>
		</div>
		<div class="flex items-center gap-3 pl-4 pr-2 py-2">
			<code class="ct-install-cmd min-w-0 p-0 bg-transparent rounded-none font-mono text-[0.9375rem] text-ink whitespace-nowrap overflow-x-auto"><span class="text-ink-tertiary select-none">$ </span>{{ cmd }}</code>
			<button
				type="button"
				class="ct-hit ct-concentric ml-auto h-8 px-3 text-[0.8125rem] font-semibold transition-colors"
				:class="copied ? 'bg-positive-soft text-positive-ink' : 'bg-fill text-ink hover:bg-fill-strong'"
				@click="copy"
			>{{ copied ? 'Copied' : 'Copy' }}</button>
		</div>
	</div>
</template>

<style scoped>
/* Both rows scroll sideways on narrow screens, without showing a scrollbar. */
.ct-install-tabs,
.ct-install-cmd {
	scrollbar-width: none;
}
.ct-install-tabs::-webkit-scrollbar,
.ct-install-cmd::-webkit-scrollbar {
	display: none;
}
</style>
