<script setup lang="ts">
import { withBase } from 'vitepress';
import { computed } from 'vue';

/**
 * One method in the reference: its name (the markdown heading, so the page's
 * contents and permalinks still find it), its signature, a link to try it,
 * then the description and examples. Made by `<!-- ct:method signature="…" -->`.
 */
const props = defineProps<{ name: string; signature?: string; code?: string }>();

// The playground reads code from the hash, without the `// →` result lines.
const tryHref = computed(() => {
	if (!props.code) return '';
	const code = props.code
		.split('\n')
		.filter((line) => !/^\s*\/\/\s?→/.test(line))
		.join('\n')
		.trim();
	return withBase(`/playground#${btoa(encodeURIComponent(code))}`);
});

// `pluck(path, key?): Collection` → the parameters and what it returns, set apart.
const parts = computed(() => {
	const sig = props.signature ?? '';
	const open = sig.indexOf('(');
	const at = sig.lastIndexOf('): ');
	return {
		params: open < 0 ? '' : sig.slice(open, at < 0 ? undefined : at + 1),
		returns: at < 0 ? '' : sig.slice(at + 3),
	};
});
</script>

<template>
	<section class="ct-method" :data-method="name">
		<div class="ct-method-head">
			<slot name="heading" />
			<a v-if="tryHref" :href="tryHref" class="ct-method-try ct-hit" :aria-label="`Try it: ${name} in the playground`">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M7 5l11 7-11 7z" />
				</svg>
				Try it
			</a>
		</div>
		<p v-if="signature" class="ct-method-sig">
			<code><span class="ct-method-name">{{ name }}</span>{{ parts.params }}<template v-if="parts.returns"><span class="ct-method-arrow"> → </span><span class="ct-method-returns">{{ parts.returns }}</span></template></code>
		</p>
		<div class="ct-method-body">
			<slot />
		</div>
	</section>
</template>

<style scoped>
.ct-method {
	padding-top: 2.5rem;
	border-top: 1px solid var(--ct-line-strong);
}
.ct-method-head {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 1rem;
}
.ct-method-head :slotted(h3) {
	margin: 0;
	font-family: var(--font-mono);
	font-size: 1.625rem;
	font-weight: 600;
	letter-spacing: -0.03em;
	line-height: 1.2;
}
.ct-method-try {
	flex: none;
	display: inline-flex;
	align-items: center;
	gap: 0.375rem;
	height: 1.875rem;
	padding: 0 0.75rem 0 0.625rem;
	border-radius: 999px;
	corner-shape: round;
	font-size: 0.8125rem;
	font-weight: 600;
	color: var(--ct-accent-ink);
	background: var(--ct-accent-soft);
	text-decoration: none;
	transition: filter var(--ct-motion-quick);
}
.ct-method-try:hover {
	filter: brightness(0.96);
}
.ct-method-try svg {
	width: 0.75rem;
	height: 0.75rem;
	fill: currentColor;
}
.ct-method-sig {
	margin: 0.625rem 0 0;
	max-width: none !important;
}
.ct-method-sig code {
	padding: 0;
	background: transparent;
	font-size: 0.9375rem;
	color: var(--ct-ink-muted);
	overflow-wrap: anywhere;
	white-space: normal;
}
.ct-method-name {
	color: var(--ct-ink);
	font-weight: 600;
}
.ct-method-arrow {
	color: var(--ct-ink-tertiary);
}
.ct-method-returns {
	color: var(--ct-syn-type);
}
.ct-method-body {
	margin-top: 1.25rem;
}
/* With the heading trimmed to its ink (styles/prose.css), the space around it is measured from the ink too. */
@supports (text-box: trim-both cap alphabetic) {
	.ct-method {
		padding-top: 2.875rem;
	}
	.ct-method-sig {
		margin-top: 1rem;
	}
}
</style>
