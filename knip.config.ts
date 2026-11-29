import type { KnipConfig } from 'knip';

export default {
	ignoreExportsUsedInFile: true,
	workspaces: {
		'.': {
			project: ['src/**/*.ts'],
			ignoreDependencies: ['@babel/parser', '@babel/traverse', '@types/babel__traverse'],
		},
	},
	// The docs site is its own workspace (docs/package.json) with its own dependencies.
	ignoreWorkspaces: ['docs'],
} satisfies KnipConfig;
