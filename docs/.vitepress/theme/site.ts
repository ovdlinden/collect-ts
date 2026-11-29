import { useData, useRoute, withBase } from 'vitepress';
import { computed } from 'vue';

/** One link in the header or the sidebar. `count` shows how many methods a reference page holds. */
export interface NavLink {
	text: string;
	link: string;
	count?: number;
}

export interface NavGroup {
	text: string;
	items: NavLink[];
}

/** The theme's config, set in `.vitepress/config.ts`. */
export interface ThemeConfig {
	nav: (NavLink & { match?: string })[];
	sidebar: NavGroup[];
	github: string;
	/** `:path` is replaced with the page's path under docs/ */
	editLink: string;
	version: string;
	laravelVersion: string;
	methodCount: number;
}

const strip = (path: string) => path.replace(/(index)?(\.html|\.md)?$/, '').replace(/\/$/, '') || '/';

/** Whether a link points at the page being read. */
export function useActive() {
	const route = useRoute();
	const current = computed(() => strip(route.path));
	return {
		current,
		isActive: (link: string) => strip(withBase(link)) === current.value,
		isWithin: (prefix: string) => current.value.startsWith(strip(withBase(prefix))),
	};
}

/** The sidebar in reading order, for the previous and next links under a page. */
export function usePrevNext() {
	const { theme } = useData<ThemeConfig>();
	const { current } = useActive();
	return computed(() => {
		const flat = theme.value.sidebar.flatMap((group) => group.items);
		const at = flat.findIndex((item) => strip(withBase(item.link)) === current.value);
		if (at < 0) return { prev: undefined, next: undefined };
		return { prev: flat[at - 1], next: flat[at + 1] };
	});
}
