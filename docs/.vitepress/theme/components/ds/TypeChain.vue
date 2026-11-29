<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * A chain as the editor sees it: each call on a stop of the rail, with the
 * type the chain has after it. The types and the completions come from the
 * TypeScript compiler at build time (`plugins/types`), never from this file.
 *
 * On first view the chain types itself out once: the completion list opens
 * inside `pluck('`, settles on the key, and the type changes from users to
 * strings. It plays in about three seconds, never loops, and is skipped for
 * reduced motion. The page renders the finished chain, so without scripts,
 * or before they load, nothing is missing.
 */
interface Step {
	code: string;
	type: string;
	completions?: string[];
}

const props = defineProps<{ steps: Step[]; compiler?: string }>();

/** The part of each type that differs from the step before: what this call changed. */
const typeParts = computed(() =>
	props.steps.map((step, i) => {
		const before = props.steps[i - 1]?.type;
		if (!before || before === step.type) return { head: step.type, changed: '', tail: '' };
		let start = 0;
		while (start < step.type.length && step.type[start] === before[start]) start++;
		let end = 0;
		while (end < step.type.length - start && step.type.at(-1 - end) === before.at(-1 - end)) end++;
		// Whole identifiers only: Collection<User> → Collection<string> marks `string`, not `s`
		while (start > 0 && /\w/.test(step.type[start - 1])) start--;
		while (end > 0 && /\w/.test(step.type[step.type.length - end])) end--;
		return {
			head: step.type.slice(0, start),
			changed: step.type.slice(start, step.type.length - end),
			tail: step.type.slice(step.type.length - end),
		};
	}),
);

/** Simple highlighting for one call: names, strings, the rest. */
function pieces(code: string): { text: string; kind: 'fn' | 'str' | 'kw' | 'punct' | 'plain' }[] {
	const out: { text: string; kind: 'fn' | 'str' | 'kw' | 'punct' | 'plain' }[] = [];
	for (const m of code.matchAll(
		/('[^']*'?)|([A-Za-z_$][\w$]*)(?=\()|(true|false|null)\b|([A-Za-z_$][\w$]*)|([^'A-Za-z_$]+)/g,
	)) {
		if (m[1]) out.push({ text: m[1], kind: 'str' });
		else if (m[2]) out.push({ text: m[2], kind: 'fn' });
		else if (m[3]) out.push({ text: m[3], kind: 'kw' });
		else if (m[4]) out.push({ text: m[4], kind: 'plain' });
		else out.push({ text: m[5], kind: 'punct' });
	}
	return out;
}

// Playback. `null` means finished: everything shows, as the server rendered it.
const at = ref<{ step: number; typed: number } | null>(null);
const typesShown = ref(props.steps.length);
const menu = ref<{ step: number; column: number; items: string[]; selected: number } | null>(null);
const played = ref(false);
const playing = computed(() => at.value !== null);

const visible = (i: number) => (at.value ? i <= at.value.step : true);
const typedCode = (i: number) => {
	const code = props.steps[i].code;
	if (!at.value || i < at.value.step) return code;
	return i === at.value.step ? code.slice(0, at.value.typed) : '';
};

let controller: AbortController | undefined;
const wait = (ms: number, signal: AbortSignal) =>
	new Promise<void>((resolve, reject) => {
		const timer = setTimeout(resolve, ms);
		signal.addEventListener('abort', () => {
			clearTimeout(timer);
			reject(signal.reason);
		});
	});

/** Keystroke gaps vary a little, the way typing does. */
const KEYS = [34, 26, 41, 29, 23, 38, 31];

async function play() {
	controller?.abort();
	controller = new AbortController();
	const { signal } = controller;
	played.value = true;
	typesShown.value = 1;
	at.value = { step: 1, typed: 0 };
	try {
		await wait(420, signal);
		for (let s = 1; s < props.steps.length; s++) {
			const { code, completions } = props.steps[s];
			at.value = { step: s, typed: 0 };
			const quote = completions ? code.search(/['"]/) : -1;
			const stopAt = quote >= 0 ? quote + 1 : code.length;
			for (let c = 1; c <= stopAt; c++) {
				at.value = { step: s, typed: c };
				await wait(KEYS[c % KEYS.length], signal);
			}
			if (completions && quote >= 0) {
				const target = completions.indexOf(code.slice(quote + 1).replace(/['")]+$/, ''));
				menu.value = { step: s, column: quote + 1, items: completions, selected: 0 };
				await wait(380, signal);
				for (let i = 1; i <= Math.max(0, target); i++) {
					menu.value = { ...menu.value, selected: i };
					await wait(i === target ? 340 : 190, signal);
				}
				menu.value = null;
				at.value = { step: s, typed: code.length };
			}
			await wait(90, signal);
			typesShown.value = s + 1;
			await wait(s === props.steps.length - 1 ? 0 : 520, signal);
		}
	} catch {
		// Replayed or left the page: the next run or nothing takes over
		return;
	} finally {
		if (!signal.aborted) {
			at.value = null;
			menu.value = null;
		}
	}
}

const root = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;

onMounted(() => {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || props.steps.length < 2) {
		root.value?.removeAttribute('data-pending');
		return;
	}
	observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			observer?.disconnect();
			play();
			root.value?.removeAttribute('data-pending');
		},
		{ threshold: 0.6 },
	);
	if (root.value) observer.observe(root.value);
});

onBeforeUnmount(() => {
	observer?.disconnect();
	controller?.abort();
});
</script>

<template>
	<figure ref="root" class="ct-typechain ct-panel m-0" data-pending :class="{ 'is-playing': playing }">
		<figcaption class="ct-typechain-head">
			<span>The type after each call</span>
			<button v-if="played && !playing" type="button" class="ct-typechain-replay ct-hit" @click="play">Replay</button>
		</figcaption>

		<ol class="ct-typechain-list" aria-hidden="true">
			<li
				v-for="(step, i) in steps"
				:key="i"
				class="ct-typechain-step"
				:class="{ 'is-hidden': !visible(i), 'is-last': i === steps.length - 1, 'is-typing': at?.step === i }"
			>
				<code class="ct-typechain-code"><span
					v-for="(piece, p) in pieces(typedCode(i))"
					:key="p"
					:class="`is-${piece.kind}`"
				>{{ piece.text }}</span><span v-if="at?.step === i" class="ct-typechain-caret" :class="{ 'is-still': menu }" /><span
					v-if="!visible(i) || at?.step === i"
					class="ct-typechain-ghost"
				>{{ step.code.slice(typedCode(i).length) }}</span><Transition name="ct-menu"><span
					v-if="menu?.step === i"
					class="ct-typechain-menu"
					:style="{ '--column': menu.column }"
				><span
					v-for="(item, n) in menu.items"
					:key="item"
					class="ct-typechain-item"
					:class="{ 'is-selected': n === menu.selected }"
				><span class="ct-typechain-glyph" />{{ item }}</span></span></Transition></code>

				<span class="ct-typechain-type" :class="{ 'is-shown': i < typesShown }">
					{{ typeParts[i].head }}<mark v-if="typeParts[i].changed">{{ typeParts[i].changed }}</mark>{{ typeParts[i].tail }}
				</span>

			</li>
		</ol>

		<p v-if="compiler" class="ct-typechain-foot">From the TypeScript {{ compiler }} compiler, run on this code when the site was built.</p>

		<ol class="sr-only">
			<li v-for="step in steps" :key="step.code"><code>{{ step.code }}</code> returns <code>{{ step.type }}</code></li>
		</ol>
	</figure>
</template>

<style scoped>
.ct-typechain {
	container-type: inline-size;
	padding: 1.25rem 1.5rem;
}
@container (min-width: 30rem) {
	.ct-typechain {
		padding: 1.5rem 1.75rem 1.25rem;
	}
}
.ct-typechain-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 1rem;
	min-height: 1.75rem;
	margin-bottom: 0.75rem;
	font-size: 0.8125rem;
	font-weight: 600;
	color: var(--ct-ink-muted);
}
.ct-typechain-foot {
	margin: 1rem 0 0;
	padding-top: 0.875rem;
	border-top: 1px solid var(--ct-line);
	font-size: 0.8125rem;
	color: var(--ct-ink-muted);
}
.ct-typechain-replay {
	height: 1.75rem;
	padding: 0 0.75rem;
	border-radius: var(--ct-radius-pill);
	corner-shape: round;
	font-size: 0.8125rem;
	font-weight: 600;
	color: var(--ct-accent-ink);
	transition: background-color var(--ct-motion-quick);
}
.ct-typechain-replay:hover {
	background: var(--ct-accent-soft);
}
@starting-style {
	.ct-typechain-replay {
		opacity: 0;
	}
}
.ct-typechain-replay {
	transition: background-color var(--ct-motion-quick), opacity var(--ct-motion-smooth);
}

/* The rail: one line through every call, a stop per call, the result filled. */
.ct-typechain-list {
	position: relative;
	list-style: none;
	margin: 0;
	padding: 0;
}
.ct-typechain-list::before {
	content: '';
	position: absolute;
	left: 0.5rem;
	top: 1.25rem;
	bottom: 1.25rem;
	width: 2px;
	margin-left: -1px;
	background: var(--ct-line-strong);
}
.ct-typechain-step {
	position: relative;
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	row-gap: 0.125rem;
	padding: 0.625rem 0 0.625rem 1.875rem;
	transition: opacity var(--ct-motion-smooth);
}
.ct-typechain-step::before {
	content: '';
	position: absolute;
	left: 0;
	top: 0.9375rem;
	width: 1rem;
	height: 1rem;
	border-radius: 50%;
	corner-shape: round;
	background: var(--ct-surface-raised);
	box-shadow: inset 0 0 0 2px var(--ct-accent);
	transition: scale var(--ct-motion-smooth), opacity var(--ct-motion-smooth);
}
.ct-typechain-step.is-last::before {
	background: var(--ct-accent);
	box-shadow: 0 0 0 4px var(--ct-accent-soft);
}
.ct-typechain-step.is-hidden::before {
	opacity: 0;
	scale: 0.6;
}

/* Wide: the call and its type on one line. Narrow: the type under the call. */
@container (min-width: 30rem) {
	.ct-typechain-step {
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 1.5rem;
		align-items: baseline;
	}
	.ct-typechain-type {
		text-align: right;
	}
}

/* One character of the code's font, as a length the completion list can use in its own font. */
@property --ct-ch {
	syntax: '<length>';
	inherits: true;
	initial-value: 0px;
}
.ct-typechain-code {
	--ct-ch: 1ch;
	position: relative;
	min-width: 0;
	padding: 0;
	background: none;
	font-size: 1rem;
	line-height: 1.6;
	white-space: pre;
	color: var(--ct-ink);
}
.ct-typechain-menu,
.ct-typechain-item {
	white-space: nowrap;
}
/* Calls after the first sit one character in, the way a chain is indented. */
.ct-typechain-step:not(:first-child) .ct-typechain-code {
	padding-left: 1ch;
}
.ct-typechain-step:not(:first-child) .ct-typechain-menu {
	margin-left: var(--ct-ch);
}
.is-fn {
	color: var(--ct-syn-function);
}
.is-str {
	color: var(--ct-syn-string);
}
.is-kw {
	color: var(--ct-syn-keyword);
}
.is-punct {
	color: var(--ct-syn-punct);
}
/* What is still to be typed keeps its room, so nothing moves while it types. */
.ct-typechain-ghost {
	visibility: hidden;
}

.ct-typechain-caret {
	display: inline-block;
	width: 2px;
	height: 1.15em;
	margin: 0 -1px;
	vertical-align: -0.2em;
	background: var(--ct-accent);
	animation: ct-caret 1s steps(1) infinite;
}
.ct-typechain-caret.is-still {
	animation: none;
}
@keyframes ct-caret {
	50% {
		opacity: 0;
	}
}

.ct-typechain-type {
	font-family: var(--font-mono);
	font-size: 0.875rem;
	line-height: 1.6;
	white-space: nowrap;
	color: var(--ct-ink-muted);
	opacity: 0;
	transition: opacity var(--ct-motion-quick);
}
.ct-typechain-step:not(:first-child) .ct-typechain-type {
	padding-left: 1ch;
}
.ct-typechain-type.is-shown {
	opacity: 1;
}
.ct-typechain-type mark {
	padding: 0.0625rem 0.25rem;
	margin: 0 -0.25rem;
	border-radius: 0.25rem;
	background: transparent;
	color: var(--ct-accent-ink);
	font-weight: 600;
}
/* While it plays, the part a call changed lights up as it arrives. */
.is-playing .ct-typechain-type.is-shown mark {
	animation: ct-changed 1.1s var(--ct-ease-smooth);
}
@keyframes ct-changed {
	from {
		background: var(--ct-accent-soft);
	}
}

/* The completion list, opened from the caret like the editor's. */
.ct-typechain-menu {
	position: absolute;
	z-index: 2;
	top: calc(100% + 0.125rem);
	left: calc(var(--column) * var(--ct-ch));
	display: flex;
	flex-direction: column;
	min-width: 11rem;
	padding: 0.25rem;
	border-radius: var(--ct-radius-sm);
	background: var(--ct-surface-raised);
	box-shadow:
		0 0 0 1px var(--ct-line-strong),
		0 0.75rem 2rem -0.75rem color-mix(in srgb, var(--ct-ink) 30%, transparent);
	font-family: var(--font-mono);
	font-size: 0.8125rem;
	transform-origin: top left;
}
.ct-typechain-item {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	height: 1.625rem;
	padding: 0 0.5rem;
	border-radius: 0.3125rem;
	color: var(--ct-ink);
}
.ct-typechain-item.is-selected {
	background: var(--ct-accent-soft);
	color: var(--ct-accent-ink);
}
.ct-typechain-glyph {
	width: 0.5rem;
	height: 0.5rem;
	border-radius: 50%;
	corner-shape: round;
	box-shadow: inset 0 0 0 1.5px currentColor;
	opacity: 0.6;
}
.ct-menu-enter-active {
	transition: opacity var(--ct-motion-quick), scale var(--ct-motion-quick);
}
.ct-menu-leave-active {
	transition: opacity 100ms var(--ct-ease-quick);
}
.ct-menu-enter-from {
	opacity: 0;
	scale: 0.97;
}
.ct-menu-leave-to {
	opacity: 0;
}

/*
 * Before the script takes over, the server's finished chain waits hidden past
 * the first call, so it doesn't flash and then rewind. If the script never
 * comes, it shows anyway.
 */
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
	.ct-typechain[data-pending] .ct-typechain-step:not(:first-child) {
		opacity: 0;
		animation: ct-failsafe 0s 2.5s forwards;
	}
}
@keyframes ct-failsafe {
	to {
		opacity: 1;
	}
}

@media (prefers-reduced-motion: reduce) {
	.ct-typechain-caret {
		animation: none;
	}
	.ct-menu-enter-from {
		scale: 1;
	}
}
</style>
