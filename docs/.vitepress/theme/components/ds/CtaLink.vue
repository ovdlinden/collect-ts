<script setup lang="ts">
// The one thing to do after reading a section: a single link, set apart.
import { withBase } from 'vitepress';

defineProps<{ href: string }>();
</script>

<template>
	<p class="ct-cta">
		<a
			:href="withBase(href)"
			class="inline-flex items-center gap-2.5 h-11 px-5 rounded-full bg-accent text-[0.9875rem] font-semibold text-surface-raised no-underline transition-[filter] hover:brightness-110 dark:text-surface"
		>
			<slot />
		</a>
	</p>
</template>
