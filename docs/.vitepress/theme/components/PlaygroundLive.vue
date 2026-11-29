<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue';
import { highlightLines } from '../composables/monaco.ts';
import { useSharedMonaco } from '../composables/useSharedMonaco.ts';
import { highlightOutput } from './Playground/format.ts';

/**
 * The live half of a doc code block. The page renders every block as static
 * HTML (plugins/markdown-playground.ts); the first click on one mounts this
 * inside it (PlaygroundHost.vue), which borrows the shared Monaco editor and
 * shows the real result of the edited code. Unedited code keeps its written
 * output. `el` is the static block: this sets its state classes and hides its
 * static parts while it is mounted.
 */
const props = defineProps<{ el: HTMLElement; code: string; expected: string; html: string }>();

type Runner = typeof import('./Playground/run.ts');

const monaco = useSharedMonaco();
const owner = {};
const root = ref<HTMLElement>();
const mount = ref<HTMLElement>();
const code = ref(props.code);
const runner = shallowRef<Runner | null>(null);
const staticLines = ref<string[]>([]);
const loading = ref(false);
const shownError = ref<string | null>(null);
let errorTimer: ReturnType<typeof setTimeout> | undefined;

const isActive = computed(() => monaco.activeOwner.value === owner);
const isEdited = computed(() => code.value !== props.code);
const isLive = computed(() => isActive.value || isEdited.value);

const result = computed<{ text: string; error: string | null }>(() => {
	if (!isEdited.value || !runner.value) return { text: props.expected, error: null };
	try {
		return { text: runner.value.formatSnippetResult(runner.value.runSnippet(code.value)), error: null };
	} catch (e) {
		return { text: '', error: e instanceof Error ? e.message : String(e) };
	}
});

// Errors show after a pause, so half-typed code does not flash red
watch(
	() => result.value.error,
	(error) => {
		clearTimeout(errorTimer);
		if (!error) shownError.value = null;
		else errorTimer = setTimeout(() => (shownError.value = error), 500);
	},
);

// While an error is pending, the last good output stays, dimmed
const lastOutput = ref(props.expected);
watch(result, ({ text, error }) => {
	if (!error) lastOutput.value = text;
});

const isPending = computed(() => result.value.error !== null && shownError.value === null);
const outputHtml = computed(() => {
	if (!shownError.value) return highlightOutput(lastOutput.value);
	const message = shownError.value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	return `<span class="output-error">${message}</span>`;
});

// The static block carries the frame, so its state classes live there.
watchEffect(() => {
	props.el.classList.toggle('is-active', isActive.value);
	props.el.classList.toggle('is-loading', loading.value);
});

/** Font metrics of the highlighted block, so the editor lines up with it. */
function measure(): { fontSize: number; lineHeight: number } {
	const line = root.value?.querySelector<HTMLElement>('pre code .line') ?? root.value;
	if (!line) return { fontSize: 14, lineHeight: 24 };
	const style = getComputedStyle(line);
	return { fontSize: Number.parseFloat(style.fontSize), lineHeight: Number.parseFloat(style.lineHeight) };
}

async function activate(event?: Event) {
	if (isActive.value || loading.value) return;
	if ((event?.target as HTMLElement | null)?.closest('button')) return;

	loading.value = true;
	const metrics = measure();
	try {
		const [module] = await Promise.all([
			runner.value ?? import('./Playground/run.ts'),
			monaco.activate(
				owner,
				() => mount.value,
				code.value,
				metrics,
				(next) => (code.value = next),
			),
		]);
		runner.value = module;
	} finally {
		loading.value = false;
	}
}

// When another block takes the editor, show this block's edited code highlighted
watch(isActive, async (active) => {
	if (!active && isEdited.value) staticLines.value = await highlightLines(code.value);
});

onMounted(() => {
	props.el.classList.add('is-live');
	// It mounts because the block was just clicked.
	activate();
});

onUnmounted(() => {
	clearTimeout(errorTimer);
	monaco.release(owner);
	props.el.classList.remove('is-live', 'is-active', 'is-loading');
});
</script>

<template>
	<div ref="root" class="playground-live" @click="activate">
		<div v-show="!isLive" class="playground-code" v-html="html" />

		<div v-show="isLive" class="language-ts playground-code">
			<div v-show="isActive" ref="mount" class="playground-editor" />
			<pre v-if="!isActive" class="shiki"><code><span v-for="(line, i) in staticLines" :key="i" class="line" v-html="line" /></code></pre>
		</div>

		<div class="playground-output" :class="{ 'is-pending': isPending }" aria-live="polite">
			<span class="playground-arrow" aria-hidden="true">→</span>
			<pre class="playground-value" v-html="outputHtml" />
			<!-- Clicking anywhere on the block edits it; for the keyboard, this is the control. -->
			<button
				type="button"
				class="playground-hint ct-hit"
				:aria-label="isActive ? 'Editing this example' : 'Edit and run this example'"
				:aria-pressed="isActive"
				@click.stop="activate()"
			>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
				<span aria-hidden="true">{{ loading ? 'Loading…' : isActive ? 'Editing' : 'Edit' }}</span>
			</button>
		</div>
	</div>
</template>
