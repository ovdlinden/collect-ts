import type { Theme } from 'vitepress';
import { defineAsyncComponent, hydrateOnVisible } from 'vue';

// Bricolage with its optical-size axis: large titles get the display cut, small headings the text cut.
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import 'virtual:group-icons.css';
import 'virtual:ct-tokens.css';
import './styles/tailwind.css';
import './styles/playground.css';

import BundleSizeInline from './components/BundleSizeInline.vue';
import BundleSizeTable from './components/BundleSizeTable.vue';
import BundleStats from './components/ds/BundleStats.vue';
import Card from './components/ds/Card.vue';
import CardGrid from './components/ds/CardGrid.vue';
import Compare from './components/ds/Compare.vue';
import CtaLink from './components/ds/CtaLink.vue';
import Hero from './components/ds/Hero.vue';
import InstallTabs from './components/ds/InstallTabs.vue';
import Rail from './components/ds/Rail.vue';
import SectionHead from './components/ds/SectionHead.vue';
import Stat from './components/ds/Stat.vue';
import StatRow from './components/ds/StatRow.vue';
import Tone from './components/ds/Tone.vue';
import TypeChain from './components/ds/TypeChain.vue';
import { pageMotion } from './composables/pageMotion.ts';
import { provideSharedMonaco } from './composables/useSharedMonaco.ts';
import Layout from './Layout.vue';

// Heavy, page-specific parts load on their own, so pages without them don't download them.
// The ones that carry generated data (every method, the benchmark results) also hydrate only once they come into view.
const MethodIndex = defineAsyncComponent({
	loader: () => import('./components/MethodIndex.vue'),
	hydrate: hydrateOnVisible(),
});
const BenchmarkSpeedup = defineAsyncComponent({
	loader: () => import('./components/BenchmarkSpeedup.vue'),
	hydrate: hydrateOnVisible(),
});
const BenchTable = defineAsyncComponent(() => import('./components/ds/BenchTable.vue'));
const LazyReadout = defineAsyncComponent(() => import('./components/ds/LazyReadout.vue'));
const DsColors = defineAsyncComponent(() => import('./components/ds/showcase/DsColors.vue'));
const DsType = defineAsyncComponent(() => import('./components/ds/showcase/DsType.vue'));
const DsSpace = defineAsyncComponent(() => import('./components/ds/showcase/DsSpace.vue'));
const DsComponents = defineAsyncComponent(() => import('./components/ds/showcase/DsComponents.vue'));
const DsMotion = defineAsyncComponent(() => import('./components/ds/showcase/DsMotion.vue'));

/**
 * collect-ts's own theme. It does not extend VitePress's default theme: every
 * part is drawn from the design system's tokens (`tokens.ts`) and components
 * (`components/ds`). Markdown reaches the components through `ct:` directives,
 * see `plugins/markdown-directives.ts`.
 */
export default {
	Layout,
	enhanceApp({ app, router }) {
		pageMotion(router);
		const components = {
			BenchmarkSpeedup,
			BenchTable,
			BundleSizeInline,
			BundleSizeTable,
			BundleStats,
			Card,
			CardGrid,
			Compare,
			CtaLink,
			DsColors,
			DsComponents,
			DsMotion,
			DsSpace,
			DsType,
			Hero,
			InstallTabs,
			LazyReadout,
			MethodIndex,
			Rail,
			SectionHead,
			Stat,
			StatRow,
			Tone,
			TypeChain,
		};
		for (const [name, component] of Object.entries(components)) app.component(name, component);
	},
	setup() {
		provideSharedMonaco();
	},
} satisfies Theme;
