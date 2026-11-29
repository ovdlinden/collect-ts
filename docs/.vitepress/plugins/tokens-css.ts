import type { Plugin } from 'vite';
import { type ColorToken, color, cssVar } from '../theme/tokens.ts';

const ID = 'virtual:ct-tokens.css';
const RESOLVED = `\0${ID}.css`;

/** The colour tokens as CSS variables: light on `:root`, dark on `.dark`. */
export function tokensCss(): string {
	const block = (mode: 'light' | 'dark') =>
		(Object.keys(color) as ColorToken[]).map((token) => `\t${cssVar(token)}: ${color[token][mode]};`).join('\n');
	return `:root {\n${block('light')}\n}\n\n.dark {\n${block('dark')}\n\tcolor-scheme: dark;\n}\n`;
}

/** Serves `virtual:ct-tokens.css`, so `tokens.ts` stays the only place a colour is written. */
export function tokensCssPlugin(): Plugin {
	return {
		name: 'ct-tokens-css',
		resolveId(id) {
			if (id === ID) return RESOLVED;
		},
		load(id) {
			if (id === RESOLVED) return tokensCss();
		},
		handleHotUpdate({ file, server }) {
			if (!file.endsWith('/theme/tokens.ts')) return;
			const mod = server.moduleGraph.getModuleById(RESOLVED);
			if (mod) server.moduleGraph.invalidateModule(mod);
		},
	};
}
