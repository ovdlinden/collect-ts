<script setup lang="ts">
import { withBase } from 'vitepress';
import methods from '../data/methods.json';

// Every documented method, alphabetically, linking to its section in the category guides
const entries = [...methods]
	.sort((a, b) => a.name.localeCompare(b.name))
	.map((m) => ({ name: m.name, href: withBase(`/collections/${m.category}#${m.name.toLowerCase()}`) }));
</script>

<template>
	<ul class="method-index">
		<li v-for="entry in entries" :key="entry.name">
			<a :href="entry.href"><code>{{ entry.name }}</code></a>
		</li>
	</ul>
</template>

<style scoped>
.method-index {
	columns: 11em 4;
	padding: 0;
	list-style: none;
}

.method-index li {
	margin: 0 0 0.25rem;
	break-inside: avoid;
}
</style>
