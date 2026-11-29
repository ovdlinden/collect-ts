import { completionsAt, HEADER, type Hover, hoversIn, type Problem, problemsIn, tidy, withFile } from './probe.ts';

/**
 * A code sample marked `types`, read the way twoslash reads one:
 *
 *   - Lines above `// ---cut---` are compiled but not shown.
 *   - `//    ^?` under a line shows the type of what the caret points at.
 *   - A line ending in `// [!code error]` must have a compiler error, which is
 *     shown under it. Any other error fails the build.
 */

const CUT = /^\s*\/\/\s*-{3}cut-{3}\s*$/;
const QUERY = /^(\s*)\/\/(\s*)\^\?\s*$/;

export interface Query {
	/** Visible line the query reads, 0-based */
	line: number;
	column: number;
	text: string;
}

export interface Analysis {
	/** The code as shown: no prelude, no query lines */
	code: string;
	hovers: Hover[];
	queries: Query[];
	problems: (Problem & { line: number; expected: boolean })[];
}

/** The visible code with its offsets into the compiled source. */
export function splitSample(raw: string): {
	prelude: string;
	code: string;
	queries: { line: number; column: number }[];
} {
	const lines = raw.replace(/\n$/, '').split('\n');
	const cut = lines.findIndex((l) => CUT.test(l));
	const prelude = cut >= 0 ? `${lines.slice(0, cut + 1).join('\n')}\n` : '';
	const body = cut >= 0 ? lines.slice(cut + 1) : lines;

	const shown: string[] = [];
	const queries: { line: number; column: number }[] = [];
	for (const line of body) {
		const q = QUERY.exec(line);
		if (q && shown.length) queries.push({ line: shown.length - 1, column: line.indexOf('^') });
		else shown.push(line);
	}
	return { prelude, code: shown.join('\n'), queries };
}

const lineStarts = (text: string) => {
	const starts = [0];
	for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
	return starts;
};
const lineAt = (starts: number[], offset: number) => {
	let line = 0;
	while (line + 1 < starts.length && starts[line + 1] <= offset) line++;
	return line;
};

const cache = new Map<string, Analysis>();

export function analyze(raw: string): Analysis {
	const hit = cache.get(raw);
	if (hit) return hit;

	const { prelude, code, queries } = splitSample(raw);
	// A sample that imports from the package brings its own names
	const header = /from ['"]collect-ts(\/[^'"]*)?['"]/.test(raw) ? '' : HEADER;
	const offset = header.length + prelude.length;
	const source = header + prelude + code;
	const starts = lineStarts(code);

	const result = withFile(source, (project, file) => {
		const hovers = hoversIn(project, file, source, offset)
			.map((h) => ({ ...h, start: h.start - offset, end: h.end - offset }))
			.filter((h) => h.start >= 0);

		const read = queries.map(({ line, column }) => {
			const at = starts[line] + column;
			const hover = hovers.find((h) => h.start <= at && at < h.end);
			return { line, column, text: hover?.text ?? 'no type here' };
		});

		const problems = problemsIn(project, file).map((p) => {
			// An error in the hidden part has no line to show it under
			if (p.start < offset) return { ...p, start: 0, end: 0, line: -1, expected: false };
			const start = p.start - offset;
			const line = lineAt(starts, start);
			const lineText = code.slice(starts[line], starts[line + 1] ?? code.length);
			return { ...p, start, end: p.end - offset, line, expected: /\[!code error\]/.test(lineText) };
		});
		return { code, hovers, queries: read, problems };
	});

	cache.set(raw, result);
	return result;
}

export interface ChainStep {
	/** The step as written, such as `.pluck('email')` */
	code: string;
	/** What the chain is after this step */
	type: string;
	/** For a step that takes a key or path: what the editor offers inside the quotes */
	completions?: string[];
}

/**
 * The type after each step of a chain written one call per line, as the
 * compiler sees it. `setup` declares the data the chain starts from.
 */
export function chainTypes(setup: string, chain: string[]): ChainStep[] {
	let source = `${HEADER}${setup.trim()}\n`;
	const marks: { at: number; quote?: number }[] = [];
	chain.forEach((step, i) => {
		const expression = chain.slice(0, i + 1).join('');
		const line = `const step${i} = ${expression};\n`;
		const quote = step.search(/['"]/);
		marks.push({
			at: source.length + 'const '.length,
			quote: quote >= 0 ? source.length + line.length - step.length - 2 + quote + 1 : undefined,
		});
		source += line;
	});

	return withFile(source, (project, file) =>
		chain.map((code, i) => {
			const type = project.checker.getTypeAtPosition(file, marks[i].at);
			const step: ChainStep = { code, type: type ? tidy(project.checker.typeToString(type)) : 'unknown' };
			const quote = marks[i].quote;
			if (quote !== undefined) {
				const offered = completionsAt(project, file, quote + 1);
				if (offered.length) step.completions = offered;
			}
			return step;
		}),
	);
}
