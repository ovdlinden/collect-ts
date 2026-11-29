<script setup lang="ts">
import sizes from '../../data/bundle-sizes.json';
import Stat from './Stat.vue';

// The bundle sizes of the current build, from `bun run build:sizes`, gzipped.
</script>

<template>
	<div class="ct-stats ct-wide grid grid-cols-1 min-[480px]:grid-cols-3 gap-6">
		<Stat :value="sizes.treeshaken.formatted" :label="`with the plugin, for a chain of ${sizes.treeshaken.methods?.length ?? 4} methods`" tone="positive" />
		<Stat :value="sizes.full.formatted" :label="`everything, all ${sizes.methodCount} methods`" />
		<Stat :value="sizes.standalone.formatted" label="one method, imported on its own" tone="complement" />
	</div>
</template>
