import * as lib from 'collect-ts';

/**
 * The published declaration files of collect-ts, so the editor knows every
 * method with its real signature and docs. Loaded only when an editor opens.
 */
const declarations = import.meta.glob<string>('../../../../../dist/**/*.d.ts', {
	query: '?raw',
	import: 'default',
	eager: true,
});

/** Declaration files keyed by the path TypeScript resolves `collect-ts` to. */
export const libFiles: Record<string, string> = Object.fromEntries(
	Object.entries(declarations).map(([path, source]) => [
		`file:///node_modules/collect-ts/${path.slice(path.indexOf('/dist/') + 6)}`,
		source,
	]),
);

/** Snippets run with every export in scope, so declare them as globals too. */
export const globalsFile = `import * as lib from 'collect-ts';
declare global {
${Object.keys(lib)
	.map((name) => `\tconst ${name}: typeof lib.${name};`)
	.join('\n')}
}
export {};
`;
