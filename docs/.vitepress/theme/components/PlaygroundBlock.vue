<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { highlightLines } from '../composables/monaco.ts';
import { useSharedMonaco } from '../composables/useSharedMonaco.ts';
import { highlightOutput } from './Playground/format.ts';

/**
 * A doc code block you can edit. It renders the normal highlighted block (the
 * slot) until clicked, then borrows the shared Monaco editor and shows the
 * real result of the edited code. Unedited code keeps its written output.
 */
const props = defineProps<{ code: string; expected: string; lang: string }>();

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

onUnmounted(() => {
	clearTimeout(errorTimer);
	monaco.release(owner);
});
</script>

<template>
	<div
		ref="root"
		class="playground-block"
		:class="{ 'is-active': isActive, 'is-loading': loading }"
		@click="activate"
	>
		<div v-show="!isLive" class="playground-code">
			<slot />
		</div>

		<div v-show="isLive" class="language-ts playground-code">
			<span class="lang">{{ lang }}</span>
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

<style scoped>
/* One frame: the code on top, its result underneath. */
.playground-block {
	position: relative;
	max-width: var(--ct-wide);
	border-radius: var(--ct-radius-md);
	background: var(--ct-code);
	box-shadow: inset 0 0 0 1px var(--ct-line);
	cursor: text;
	outline: none;
	transition: box-shadow var(--ct-motion-quick);
}
.playground-block:not(.is-active):hover {
	box-shadow: inset 0 0 0 1px var(--ct-line-strong);
}
.playground-block.is-active {
	box-shadow: inset 0 0 0 1px var(--ct-accent);
}
.playground-block:has(.playground-hint:focus-visible) {
	box-shadow: inset 0 0 0 1px var(--ct-accent);
}

.playground-code :deep(div[class*='language-']),
.playground-code[class*='language-'] {
	margin: 0 !important;
	max-width: none;
	border-radius: var(--ct-radius-md) var(--ct-radius-md) 0 0;
	background: transparent;
	box-shadow: none;
}
.playground-code :deep(pre),
.playground-code pre {
	padding-bottom: 0.75rem;
}

.playground-editor {
	min-height: 2.5rem;
}

.playground-output {
	display: flex;
	align-items: baseline;
	gap: 0.75em;
	padding: 0.5rem 1.125rem 0.75rem;
	border-top: 1px dashed var(--ct-line-strong);
	font-family: var(--font-mono);
	font-size: 0.875rem;
	line-height: 1.7;
	transition: opacity var(--ct-motion-quick);
}
.playground-output.is-pending {
	opacity: 0.45;
}
.playground-arrow {
	flex-shrink: 0;
	color: var(--ct-ink-tertiary);
}
.playground-value {
	flex: 1;
	min-width: 0;
	margin: 0;
	padding: 0;
	background: none;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	color: var(--ct-syn-output);
}
.playground-hint {
	flex-shrink: 0;
	align-self: center;
	display: inline-flex;
	align-items: center;
	gap: 0.3125rem;
	font-family: var(--font-sans);
	font-size: 0.75rem;
	font-weight: 600;
	color: var(--ct-ink-tertiary);
	transition: color var(--ct-motion-quick);
}
.playground-hint svg {
	width: 0.8125rem;
	height: 0.8125rem;
}
.playground-block:not(.is-active):hover .playground-hint,
.playground-hint:focus-visible,
.playground-block.is-active .playground-hint,
.playground-block.is-loading .playground-hint {
	color: var(--ct-accent-ink);
}
/* The edit cue replaces the language label: every live block is TypeScript. */
.playground-block :deep(span.lang) {
	display: none;
}

@media (max-width: 639px) {
	.playground-block {
		margin-left: calc(-1 * var(--ct-gutter, 1rem));
		margin-right: calc(-1 * var(--ct-gutter, 1rem));
		border-radius: 0;
		box-shadow: inset 0 1px 0 var(--ct-line), inset 0 -1px 0 var(--ct-line);
	}
	.playground-code :deep(div[class*='language-']),
	.playground-code[class*='language-'] {
		border-radius: 0;
		box-shadow: none !important;
		margin: 0 !important;
	}
}
</style>
