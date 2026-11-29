import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfigWithTheme } from 'vitepress';
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons';
import llmstxt from 'vitepress-plugin-llms';
import pkg from '../../package.json' with { type: 'json' };
import { directivesPlugin } from './plugins/markdown-directives.ts';
import { playgroundPlugin } from './plugins/markdown-playground.ts';
import { transformerOutputLines } from './plugins/shiki-output.ts';
import { tokensCssPlugin } from './plugins/tokens-css.ts';
import { close as closeTypes } from './plugins/types/probe.ts';
import { transformerTypes } from './plugins/types/shiki-types.ts';
import { relayDark, relayLight } from './theme/shiki.ts';
import type { NavGroup, ThemeConfig } from './theme/site.ts';

const site = {
	title: 'collect-ts',
	description:
		"Laravel's collections, typed for TypeScript. The same methods, with keys, paths and item types that follow every step.",
	github: 'https://github.com/ovdlinden/collect-ts',
};

// How many methods each reference page holds, from the generated method list.
const methodsFile = fileURLToPath(new URL('./theme/data/methods.json', import.meta.url));
const methods: { category: string }[] = existsSync(methodsFile) ? JSON.parse(readFileSync(methodsFile, 'utf8')) : [];
const count = (category: string) => methods.filter((m) => m.category === category).length || undefined;

// The live code blocks load Monaco from a CDN; it is the version installed here, so editor and types agree.
const monacoVersion: string = JSON.parse(
	readFileSync(
		fileURLToPath(import.meta.resolve('monaco-editor').replace(/esm\/vs\/index\.js$/, 'package.json')),
		'utf8',
	),
).version;

const REFERENCE = [
	'creating',
	'finding',
	'filtering',
	'transforming',
	'grouping',
	'aggregating',
	'sorting',
	'combining',
	'checking',
];
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

const sidebar: NavGroup[] = [
	{
		text: 'Guide',
		items: [
			{ text: 'Quick start', link: '/guide/quick-start' },
			{ text: 'Types', link: '/guide/types' },
			{ text: 'Lazy collections', link: '/guide/lazy' },
			{ text: 'Patterns', link: '/guide/patterns' },
			{ text: 'Tree-shaking', link: '/guide/tree-shaking' },
			{ text: 'Extending', link: '/guide/extending' },
			{ text: 'Performance', link: '/guide/performance' },
		],
	},
	{
		text: 'Coming from',
		items: [
			{ text: 'Laravel', link: '/coming-from/laravel' },
			{ text: 'JavaScript', link: '/coming-from/javascript' },
			{ text: 'Lodash', link: '/coming-from/lodash' },
		],
	},
	{
		text: 'Reference',
		items: [
			{ text: 'All methods', link: '/reference/', count: methods.length || undefined },
			...REFERENCE.map((c) => ({ text: title(c), link: `/reference/${c}`, count: count(c) })),
		],
	},
];

// Addresses from before 1.0. Each gets a page that forwards to the new one, keeping the #method.
const REDIRECTS: Record<string, string> = {
	'/00-quickstart': '/guide/quick-start',
	'/01-typescript': '/guide/types',
	'/02-patterns': '/guide/patterns',
	'/03-lazy': '/guide/lazy',
	'/05-benchmarks': '/guide/performance',
	'/for/laravel-developers': '/coming-from/laravel',
	'/for/javascript-developers': '/coming-from/javascript',
	'/for/lodash-users': '/coming-from/lodash',
	'/collections/': '/reference/',
	'/collections/extending': '/guide/extending',
	...Object.fromEntries(REFERENCE.map((c) => [`/collections/${c}`, `/reference/${c}`])),
};

export default defineConfigWithTheme<ThemeConfig>({
	title: site.title,
	description: site.description,
	lang: 'en',
	base: '/',
	cleanUrls: true,
	lastUpdated: true,
	appearance: true,

	srcExclude: ['README.md', '.ai/**', 'scripts/**'],

	head: [
		['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
		['meta', { name: 'theme-color', content: '#f5f6f8', media: '(prefers-color-scheme: light)' }],
		['meta', { name: 'theme-color', content: '#0f131a', media: '(prefers-color-scheme: dark)' }],
	],

	// Link previews: the page's own title and description. The fonts the first screen needs load first.
	transformHead({ title, description, assets }) {
		const fonts = [/figtree-latin-wght-normal[\w.-]*\.woff2$/, /bricolage-grotesque-latin-opsz-normal[\w.-]*\.woff2$/]
			.map((pattern) => assets.find((asset) => pattern.test(asset)))
			.filter((asset): asset is string => asset !== undefined);
		return [
			...fonts.map((href): [string, Record<string, string>] => [
				'link',
				{ rel: 'preload', href, as: 'font', type: 'font/woff2', crossorigin: '' },
			]),
			['meta', { property: 'og:type', content: 'website' }],
			['meta', { property: 'og:site_name', content: site.title }],
			['meta', { property: 'og:title', content: title }],
			['meta', { property: 'og:description', content: description }],
			['meta', { name: 'twitter:card', content: 'summary' }],
		];
	},

	buildEnd({ outDir }) {
		closeTypes();
		for (const [from, to] of Object.entries(REDIRECTS)) {
			const file = join(outDir, from.endsWith('/') ? `${from}index.html` : `${from}.html`);
			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(
				file,
				`<!doctype html><meta charset="utf-8"><title>Moved to ${to}</title><link rel="canonical" href="${to}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)} + location.hash)</script><p>This page moved to <a href="${to}">${to}</a>.</p>\n`,
			);
		}
	},

	markdown: {
		config: (md) => {
			md.use(groupIconMdPlugin);
			md.use(playgroundPlugin);
			md.use(directivesPlugin);
		},
		codeTransformers: [transformerOutputLines(), transformerTypes()],
		theme: { light: relayLight, dark: relayDark },
		lineNumbers: false,
	},

	themeConfig: {
		nav: [
			{ text: 'Guide', link: '/guide/quick-start', match: '/guide/' },
			{ text: 'Reference', link: '/reference/', match: '/reference/' },
			{ text: 'Playground', link: '/playground' },
		],
		sidebar,
		github: site.github,
		editLink: `${site.github}/edit/main/:path`,
		version: pkg.version,
		laravelVersion: pkg.laravelCollectionVersion,
		methodCount: methods.length,
	},

	vite: {
		define: { __MONACO_VERSION__: JSON.stringify(monacoVersion) },
		plugins: [tokensCssPlugin(), tailwindcss(), groupIconVitePlugin(), llmstxt({ excludeIndexPage: false })],
		resolve: {
			alias: {
				'collect-ts': fileURLToPath(new URL('../../dist/index.js', import.meta.url)),
			},
		},
	},

	ignoreDeadLinks: [/^https:\/\/laravel\.com/],
});
