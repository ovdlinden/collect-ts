<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * The type of a name in a code block, shown on hover, or on tap on a touch
 * screen. The build puts what the compiler knows on every name as
 * `data-type` (plugins/types); this one popover shows it for whichever name
 * you point at. It sits in the top layer, anchored to the name with CSS anchor
 * positioning, so a scrolling code block never clips it.
 *
 * Pointing across code is something you do constantly, so it appears at once
 * and fades in quickly; there is no delay to wait out.
 */
const tip = ref<HTMLElement>();
const parts = ref<{ text: string; kind: string }[]>([]);
let current: HTMLElement | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
// Decided after mount, so the server's render and the browser's agree.
const anchored = ref(false);

/** Light highlighting for a type, in the syntax colors. */
function highlight(type: string) {
	const out: { text: string; kind: string }[] = [];
	const re =
		/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(const|let|function|method|property|parameter|interface|type|class|readonly|keyof|typeof|extends|infer|new|true|false)\b|\b(string|number|boolean|bigint|symbol|undefined|null|unknown|any|never|void|object)\b|([A-Za-z_$][\w$]*)(?=\()|([A-Z][\w$]*)|([A-Za-z_$][\w$]*)|([^"'A-Za-z_$]+)/g;
	const kinds = ['str', 'kw', 'prim', 'fn', 'type', 'name', 'punct'];
	for (const m of type.matchAll(re)) out.push({ text: m[0], kind: kinds[m.slice(1).findIndex(Boolean)] ?? 'punct' });
	return out;
}

function place(el: HTMLElement) {
	const popover = tip.value;
	if (!popover) return;
	if (anchored.value) {
		current?.style.removeProperty('anchor-name');
		el.style.setProperty('anchor-name', '--ct-typetip');
		return;
	}
	// Without anchor positioning: under the name, kept inside the screen.
	const r = el.getBoundingClientRect();
	const width = popover.offsetWidth;
	popover.style.left = `${Math.max(8, Math.min(r.left, innerWidth - width - 8))}px`;
	const below = r.bottom + 6 + popover.offsetHeight < innerHeight;
	popover.style.top = `${below ? r.bottom + 6 : r.top - 6 - popover.offsetHeight}px`;
}

function show(el: HTMLElement) {
	clearTimeout(hideTimer);
	if (el === current) return;
	const type = el.dataset.type;
	const popover = tip.value;
	if (!type || !popover) return;
	parts.value = highlight(type);
	if (!popover.matches(':popover-open')) popover.showPopover();
	if (anchored.value) place(el);
	else requestAnimationFrame(() => place(el));
	current = el;
}

function hide(now = false) {
	clearTimeout(hideTimer);
	const run = () => {
		current?.style.removeProperty('anchor-name');
		current = null;
		if (tip.value?.matches(':popover-open')) tip.value.hidePopover();
	};
	// A short grace, so moving from one name to the next doesn't blink
	if (now) run();
	else hideTimer = setTimeout(run, 90);
}

const refOf = (target: EventTarget | null) =>
	target instanceof Element ? target.closest<HTMLElement>('.ct-ref[data-type]') : null;
const onOver = (e: PointerEvent) => {
	if (e.pointerType === 'touch') return;
	const el = refOf(e.target);
	if (el) show(el);
};
const onOut = (e: PointerEvent) => {
	if (refOf(e.target) && !refOf(e.relatedTarget)) hide();
};
const onFocus = (e: FocusEvent) => {
	const el = refOf(e.target);
	if (el) show(el);
};
const onBlur = (e: FocusEvent) => {
	if (refOf(e.target)) hide();
};
const onKey = (e: KeyboardEvent) => {
	if (e.key === 'Escape') hide(true);
};
const onScroll = () => {
	if (!anchored.value && current) hide(true);
};

onMounted(() => {
	anchored.value = CSS.supports('anchor-name: --a');
	document.addEventListener('pointerover', onOver);
	document.addEventListener('pointerout', onOut);
	document.addEventListener('focusin', onFocus);
	document.addEventListener('focusout', onBlur);
	document.addEventListener('keydown', onKey);
	addEventListener('scroll', onScroll, { passive: true, capture: true });
});
onBeforeUnmount(() => {
	document.removeEventListener('pointerover', onOver);
	document.removeEventListener('pointerout', onOut);
	document.removeEventListener('focusin', onFocus);
	document.removeEventListener('focusout', onBlur);
	document.removeEventListener('keydown', onKey);
	removeEventListener('scroll', onScroll, { capture: true });
	clearTimeout(hideTimer);
});
</script>

<template>
	<div ref="tip" popover="manual" role="tooltip" class="ct-typetip" :class="{ 'is-anchored': anchored }">
		<code><span v-for="(part, i) in parts" :key="i" :class="`is-${part.kind}`">{{ part.text }}</span></code>
	</div>
</template>

<style>
/* A name the compiler knows: a quiet fill while you point at it. */
.ct-ref {
	border-radius: 0.1875rem;
	outline: none;
	transition: background-color var(--ct-motion-quick);
}
.ct-ref:is(:hover, :focus) {
	background: var(--ct-fill);
}

.ct-typetip {
	position: fixed;
	inset: auto;
	margin: 0;
	width: max-content;
	max-width: min(34rem, calc(100vw - 2rem));
	padding: 0.4375rem 0.6875rem;
	border: 0;
	border-radius: var(--ct-radius-sm);
	background: var(--ct-surface-raised);
	color: var(--ct-ink);
	box-shadow:
		0 0 0 1px var(--ct-line-strong),
		0 0.5rem 1.5rem -0.5rem color-mix(in srgb, var(--ct-ink) 22%, transparent);
	font-family: var(--font-mono);
	font-size: 0.8125rem;
	line-height: 1.55;
	pointer-events: none;
	opacity: 0;
	translate: 0 -0.125rem;
	transition:
		opacity var(--ct-motion-quick),
		translate var(--ct-motion-quick),
		overlay var(--ct-dur-quick) allow-discrete,
		display var(--ct-dur-quick) allow-discrete;
}
.ct-typetip.is-anchored {
	position-anchor: --ct-typetip;
	position-area: bottom span-right;
	position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
	margin-block: 0.375rem;
}
.ct-typetip:popover-open {
	opacity: 1;
	translate: 0 0;
}
@starting-style {
	.ct-typetip:popover-open {
		opacity: 0;
		translate: 0 -0.125rem;
	}
}
.ct-typetip code {
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	font-variant-ligatures: none;
}
.ct-typetip .is-str {
	color: var(--ct-syn-string);
}
.ct-typetip .is-kw {
	color: var(--ct-syn-keyword);
}
.ct-typetip .is-prim,
.ct-typetip .is-type {
	color: var(--ct-syn-type);
}
.ct-typetip .is-fn {
	color: var(--ct-syn-function);
}
.ct-typetip .is-punct {
	color: var(--ct-syn-punct);
}
@media (prefers-reduced-motion: reduce) {
	.ct-typetip {
		translate: none;
	}
}
</style>
