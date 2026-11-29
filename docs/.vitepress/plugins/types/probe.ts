import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { getTokenAtPosition, type Node, SyntaxKind } from 'typescript/unstable/ast';
import {
	API,
	type Checker,
	type Project,
	type Signature,
	SymbolFlags,
	type Symbol as TsSymbol,
} from 'typescript/unstable/sync';

/**
 * Asks the TypeScript 7 compiler about a code sample, through its native API.
 *
 * Every sample is a file in one virtual project next to the docs, so
 * `collect-ts` resolves to the built package exactly as it does for a reader.
 * The compiler runs as one tsgo process for the whole build; each sample is a
 * file change on it, which takes about a millisecond.
 */

/** The compiler's version, for pages that say where their types come from. */
export const COMPILER_VERSION: string = createRequire(import.meta.url)('typescript/package.json').version;

const DIR = fileURLToPath(new URL('../../.types/', import.meta.url));
const CONFIG = `${DIR}tsconfig.json`;

/** Samples see the library's exports without importing them, like the playground. */
export const HEADER = "import { collect, Collection, LazyCollection } from 'collect-ts';\n";

const files = new Map<string, string>([
	[
		CONFIG,
		JSON.stringify({
			compilerOptions: {
				strict: true,
				target: 'es2023',
				// Examples log with console and fetch data, as they would in a browser
				lib: ['es2023', 'dom', 'dom.iterable'],
				module: 'esnext',
				moduleResolution: 'bundler',
				noEmit: true,
				skipLibCheck: true,
				noUnusedLocals: false,
				// The package as just built, not the copy the docs workspace installed
				paths: {
					'collect-ts': ['../../../dist/index.d.ts'],
					'collect-ts/*': ['../../../dist/*/index.d.ts', '../../../dist/*'],
				},
			},
			include: ['*.ts'],
		}),
	],
]);

// What samples may use without declaring it: the shared data model and a few shims
for (const name of ['fixtures.d.ts', 'shims.d.ts'])
	files.set(`${DIR}${name}`, readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'));

const inDir = (path: string) => path.replace(/\/$/, '') === DIR.replace(/\/$/, '');

let api: API | undefined;
let project: Project | undefined;

function connect(): API {
	if (api) return api;
	api = new API({
		cwd: DIR,
		fs: {
			readFile: (f) => files.get(f),
			fileExists: (f) => (files.has(f) ? true : undefined),
			directoryExists: (d) => (inDir(d) ? true : undefined),
			getAccessibleEntries: (d) =>
				inDir(d) ? { files: [...files.keys()].map((f) => f.slice(DIR.length)), directories: [] } : undefined,
		},
	});
	project = api.updateSnapshot({ openProjects: [CONFIG] }).getProject(CONFIG);
	process.once('exit', close);
	return api;
}

/** Stops the compiler process. The build calls it when it ends, so the process can exit. */
export function close(): void {
	api?.close();
	api = undefined;
	project = undefined;
}

/** The one file every sample is written to in turn. Changing a file is far cheaper than adding one. */
const SAMPLE = `${DIR}sample.ts`;
files.set(SAMPLE, 'export {};\n');

/** Compiles `source` in the sample file and hands the project and the file to `read`. */
export function withFile<R>(source: string, read: (project: Project, file: string) => R): R {
	const client = connect();
	files.set(SAMPLE, source);
	project = client.updateSnapshot({ fileChanges: { changed: [SAMPLE] } }).getProject(CONFIG);
	if (!project) throw new Error('[docs] the TypeScript project for code samples did not load');
	return read(project, SAMPLE);
}

/**
 * The type as the reader should see it. A list's kind is the default, so
 * `Collection<User, "array">` reads as the equivalent `Collection<User>`.
 * `collect()` returns a `ProxiedCollection`: a `Collection` that also takes
 * higher-order calls like `users.map.name`. It reads as the `Collection` it is.
 */
export function tidy(type: string): string {
	return type.replace(/, "array">/g, '>').replace(/\bProxied(Collection|LazyCollection)</g, '$1<');
}

const typeOf = (checker: Checker, symbol: TsSymbol) => {
	const type = checker.getTypeOfSymbol(symbol);
	return type ? tidy(checker.typeToString(type)) : 'unknown';
};

function isOptional(project: Project, parameter: TsSymbol): boolean {
	const node = parameter.valueDeclaration?.resolve(project) as
		| (Node & { questionToken?: unknown; initializer?: unknown; dotDotDotToken?: unknown })
		| undefined;
	return Boolean(node?.questionToken || node?.initializer);
}

function signatureText(project: Project, name: string, signature: Signature): string {
	const checker = project.checker;
	const parameters = signature
		.getParameters()
		.map((p) => `${p.name}${isOptional(project, p) ? '?' : ''}: ${typeOf(checker, p)}`)
		.join(', ');
	const returns = checker.getReturnTypeOfSignature(signature);
	return `${name}(${parameters}): ${returns ? tidy(checker.typeToString(returns)) : 'void'}`;
}

const KIND: [SymbolFlags, string][] = [
	[SymbolFlags.Interface, 'interface'],
	[SymbolFlags.TypeAlias, 'type'],
	[SymbolFlags.Class, 'class'],
	[SymbolFlags.Method, 'method'],
	[SymbolFlags.Function, 'function'],
	[SymbolFlags.Property, 'property'],
	[SymbolFlags.BlockScopedVariable, 'const'],
	[SymbolFlags.FunctionScopedVariable, 'parameter'],
	[SymbolFlags.Alias, 'import'],
];

export interface Hover {
	start: number;
	end: number;
	/** What the compiler knows here, written as a declaration: `const emails: string[]` */
	text: string;
}

/**
 * What the compiler says about every identifier in `source` from `from` on: a
 * call shows the signature it resolved to, anything else its name and type.
 * Symbols and types are asked for in one batch each, since every question to
 * the compiler is a round trip to the tsgo process.
 */
export function hoversIn(project: Project, file: string, source: string, from: number): Hover[] {
	const checker = project.checker;
	const sourceFile = project.program.getSourceFile(file);
	if (!sourceFile) return [];

	const names: { token: Node & { text: string }; position: number }[] = [];
	const seen = new Set<number>();
	for (const match of source.slice(from).matchAll(/[A-Za-z_$][\w$]*/g)) {
		const position = from + (match.index ?? 0);
		const token = getTokenAtPosition(sourceFile, position) as Node & { text: string };
		if (token.kind !== SyntaxKind.Identifier || seen.has(token.end)) continue;
		seen.add(token.end);
		names.push({ token, position: token.end - token.text.length });
	}
	if (!names.length) return [];

	const positions = names.map((n) => n.position);
	const symbols = checker.getSymbolAtPosition(file, positions);
	const types = checker.getTypeAtPosition(file, positions);

	const hovers: Hover[] = [];
	names.forEach(({ token, position }, i) => {
		const symbol = symbols[i];
		if (!symbol) return;
		const name = token.text;
		const span = { start: position, end: token.end };

		const parent = token.parent as Node & { name?: Node; expression?: Node };
		const access = parent?.kind === SyntaxKind.PropertyAccessExpression && parent.name === token ? parent : token;
		const call = access.parent as Node & { expression?: Node };
		if (call?.kind === SyntaxKind.CallExpression && call.expression === access) {
			const signature = checker.getResolvedSignature(call);
			if (signature) {
				hovers.push({ ...span, text: signatureText(project, name, signature) });
				return;
			}
		}

		const kind = KIND.find(([flag]) => symbol.flags & flag)?.[1];
		if (kind === 'import') return;
		if (kind === 'interface' || kind === 'type' || kind === 'class') {
			hovers.push({ ...span, text: `${kind} ${name}` });
			return;
		}
		const type = types[i];
		const shown = type ? tidy(checker.typeToString(type)) : 'unknown';
		const label = kind === 'property' || kind === 'method' ? kind : (kind ?? 'const');
		hovers.push({ ...span, text: `${label} ${name}: ${shown}` });
	});
	return hovers;
}

export interface Problem {
	start: number;
	end: number;
	code: number;
	message: string;
}

/** The compiler's errors in the file, syntax and types. */
export function problemsIn(project: Project, file: string): Problem[] {
	const flatten = (d: { text: string; messageChain?: readonly { text: string; messageChain?: unknown }[] }): string =>
		[d.text, ...(d.messageChain ?? []).map((m) => flatten(m as typeof d))].join(' ');
	return [...project.program.getSyntacticDiagnostics(file), ...project.program.getSemanticDiagnostics(file)].map(
		(d) => ({ start: d.pos, end: d.end, code: d.code, message: tidy(flatten(d)) }),
	);
}

/** Completions the editor offers at `position`, in the order it lists them. */
export function completionsAt(project: Project, file: string, position: number): string[] {
	const info = project.checker.getCompletionsAtPosition(file, position);
	return [...(info?.entries ?? [])]
		.sort((a, b) => (a.sortText ?? '').localeCompare(b.sortText ?? '') || a.name.localeCompare(b.name))
		.map((e) => e.name);
}
