import type { KnipConfig } from 'knip';

export default {
	project: ['src/**/*.ts'],
	ignoreExportsUsedInFile: true,
	ignoreDependencies: [
		'@babel/parser',
		'@babel/traverse',
		'@types/babel__traverse',
		// VitePress docs (not in src/ scope; .vue imports are not followed)
		'acorn-loose',
		'@monaco-editor/loader',
		'markdown-it-container',
		'tailwindcss',
		'terrastruct-d2-bin',
	],
} satisfies KnipConfig;
