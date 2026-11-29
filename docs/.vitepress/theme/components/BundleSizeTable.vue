<script setup lang="ts">
import sizes from '../data/bundle-sizes.json';

// The bundle sizes of the current build, from `bun run build:sizes`, minified and gzipped.
const methods = (sizes.treeshaken as { methods?: string[] }).methods ?? [];
</script>

<template>
	<table>
		<thead>
			<tr>
				<th>What you import</th>
				<th>Size, gzipped</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<td>Everything, all {{ sizes.methodCount }} methods</td>
				<td>{{ sizes.full.formatted }}</td>
			</tr>
			<tr>
				<td>With the plugin, a chain of {{ methods.length || 4 }} methods<template v-if="methods.length"> ({{ methods.join(', ') }})</template></td>
				<td>{{ sizes.treeshaken.formatted }}</td>
			</tr>
			<tr>
				<td>One function from <code>collect-ts/fn</code></td>
				<td>{{ sizes.standalone.formatted }}</td>
			</tr>
		</tbody>
	</table>
</template>
