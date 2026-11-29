#!/usr/bin/env bun
/**
 * Generates the method reference, docs/reference/{category}.md, from JSDoc.
 *
 * Sources:
 * 1. src/core/api.ts - The public Collection API: every method signature and its JSDoc
 * 2. src/core/Collection.ts - Methods CoreCollection declares itself (all, count, ...)
 * 3. src/core/LazyCollection.ts - Lazy collection methods
 *
 * Run: bun run docs:guides
 *
 * This ensures the guide pages stay in sync with the JSDoc source-of-truth.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { collect } from '../src/index.ts';

interface ExampleBlock {
	prose: string;
	code: string;
}

interface MethodSearchData {
	name: string;
	category: string;
	description: string;
	signature: string;
}

interface SeeRef {
	method: string;
	description: string;
}

interface MethodDoc {
	name: string;
	/** `pluck(path, key?): Collection`, from the declaration the JSDoc sits on */
	signature?: string;
	category: string;
	group: string;
	description: string;
	examples: ExampleBlock[];
	see: SeeRef[];
}

interface CategoryDescription {
	category: string;
	description: string;
}

const CATEGORY_MAP: Record<string, string> = {
	// Direct category mappings (new canonical names)
	Creating: 'creating',
	Finding: 'finding',
	Filtering: 'filtering',
	Transforming: 'transforming',
	Grouping: 'grouping',
	Aggregating: 'aggregating',
	Sorting: 'sorting',
	Combining: 'combining',
	Checking: 'checking',
	// Legacy category mappings (for backwards compatibility)
	Getting: 'finding',
	Reducing: 'aggregating',
	Merging: 'combining',
	'Set Operations': 'combining',
	Slicing: 'filtering',
	Mapping: 'transforming',
	Mutating: 'transforming',
	Conditional: 'checking',
	String: 'transforming',
	Iteration: 'transforming',
	Utility: 'finding',
	Searching: 'finding',
	Static: 'finding',
};

const CATEGORY_TITLES: Record<string, string> = {
	creating: 'Creating',
	filtering: 'Filtering',
	transforming: 'Transforming',
	grouping: 'Grouping',
	aggregating: 'Aggregating',
	finding: 'Finding',
	sorting: 'Sorting',
	combining: 'Combining',
	checking: 'Checking',
};

/**
 * Check if a line looks like the START of code.
 */
function isCodeStart(line: string): boolean {
	const trimmed = line.trim();
	if (!trimmed) return false;

	return (
		trimmed.startsWith('const ') ||
		trimmed.startsWith('let ') ||
		trimmed.startsWith('var ') ||
		trimmed.startsWith('class ') ||
		trimmed.startsWith('function ') ||
		trimmed.startsWith('collect(') ||
		trimmed.startsWith('collection.') ||
		trimmed.startsWith('Collection.') || // Static method calls
		/^[a-zA-Z_$][a-zA-Z0-9_$]*\s*[.(]/.test(trimmed) // Include uppercase
	);
}

/**
 * Check if a line is code continuation (inside a code block).
 */
function isCodeContinuation(line: string): boolean {
	const trimmed = line.trim();
	if (!trimmed) return true; // Empty lines inside code are ok

	return (
		trimmed.startsWith('const ') ||
		trimmed.startsWith('let ') ||
		trimmed.startsWith('var ') ||
		trimmed.startsWith('collect(') ||
		trimmed.startsWith('collection') ||
		trimmed.startsWith('Collection.') || // Static method calls
		trimmed.startsWith('users') ||
		trimmed.startsWith('products') ||
		trimmed.startsWith('orders') ||
		trimmed.startsWith('items') ||
		trimmed.startsWith('result') ||
		trimmed.startsWith('// →') ||
		trimmed.startsWith('//') || // Output continuation lines (multi-line output)
		trimmed.startsWith('.') ||
		trimmed.startsWith(')') ||
		trimmed.startsWith(']') ||
		trimmed.startsWith('}') ||
		trimmed.startsWith('{') ||
		trimmed.startsWith('[') ||
		trimmed.startsWith('(') ||
		/^[a-zA-Z_$][a-zA-Z0-9_$]*\s*[.([]/.test(trimmed) || // Include uppercase
		/^[a-zA-Z_$][a-zA-Z0-9_$]*\s*$/.test(trimmed) // Include uppercase
	);
}

/**
 * Parse an @example block into prose + code.
 * Prose comes before the code. Anything after `// →` that isn't code is trailing prose
 * that belongs to the NEXT example (returned separately).
 */
function parseExampleBlock(content: string): { block: ExampleBlock; trailingProse: string } {
	const lines = content.split('\n');
	const proseLines: string[] = [];
	const codeLines: string[] = [];
	const trailingLines: string[] = [];

	let state: 'prose' | 'code' | 'trailing' = 'prose';
	let sawOutput = false;

	for (const line of lines) {
		const trimmed = line.trim();

		if (state === 'prose') {
			if (isCodeStart(line)) {
				state = 'code';
				codeLines.push(line);
			} else {
				proseLines.push(line);
			}
		} else if (state === 'code') {
			if (trimmed.startsWith('// →')) {
				sawOutput = true;
				codeLines.push(line);
			} else if (sawOutput && trimmed && !isCodeContinuation(line)) {
				// After output, non-code line means we're in trailing prose
				state = 'trailing';
				trailingLines.push(line);
			} else if (isCodeContinuation(line)) {
				codeLines.push(line);
			} else {
				// Non-code after code but before output - shouldn't happen in well-formed JSDoc
				codeLines.push(line);
			}
		} else {
			// trailing
			trailingLines.push(line);
		}
	}

	return {
		block: {
			prose: proseLines.join('\n').trim(),
			code: codeLines.join('\n').trim(),
		},
		trailingProse: trailingLines.join('\n').trim(),
	};
}

/**
 * Parse @see references with descriptions.
 * Supports:
 *   @see {@link method} — description
 *   @see {@link method} - description
 *   @see {@link method}
 */
function parseSeeRefs(jsdoc: string): SeeRef[] {
	const refs: SeeRef[] = [];
	const seePattern = /@see\s+\{@link\s+(\w+)\}(?:\s*[—-]\s*(.+))?/g;

	for (const match of jsdoc.matchAll(seePattern)) {
		refs.push({
			method: match[1],
			description: match[2]?.trim() || '',
		});
	}

	return refs;
}

/**
 * Parse @categoryDescription blocks.
 */
function parseCategoryDescriptions(source: string): CategoryDescription[] {
	const descriptions: CategoryDescription[] = [];
	const pattern = /@categoryDescription\s+(\w+)\s+([\s\S]*?)(?=\s*\*\s*@|\s*\*\/)/g;

	// Find all JSDoc blocks
	const jsdocPattern = /\/\*\*[\s\S]*?\*\//g;

	for (const jsdocMatch of source.matchAll(jsdocPattern)) {
		const jsdoc = jsdocMatch[0];

		for (const match of jsdoc.matchAll(pattern)) {
			const category = match[1].trim();
			const desc = match[2]
				.replace(/^\s*\*\s?/gm, '')
				.replace(/\n\s*\n/g, '\n')
				.trim();

			descriptions.push({ category, description: desc });
		}
	}

	return descriptions;
}

function stripGenerics(str: string): string {
	let result = '';
	let depth = 0;
	for (const char of str) {
		if (char === '<') depth++;
		else if (char === '>') depth--;
		else if (depth === 0) result += char;
	}
	return result;
}

function splitTopLevel(str: string, delimiter: string): string[] {
	const parts: string[] = [];
	let current = '';
	let depth = 0;

	let prev = '';
	for (const char of str) {
		const arrow = char === '>' && prev === '=';
		prev = char;
		if (char === '<' || char === '(' || char === '[' || char === '{') depth++;
		else if (!arrow && (char === '>' || char === ')' || char === ']' || char === '}')) depth--;
		else if (char === delimiter && depth === 0) {
			parts.push(current.trim());
			current = '';
			continue;
		}
		current += char;
	}
	if (current.trim()) parts.push(current.trim());

	return parts;
}

function simplifyParams(params: string): string {
	if (!params.trim()) return '';

	return collect(splitTopLevel(params, ','))
		.map((p) => {
			const match = p.trim().match(/^(\.\.\.)?_?(\w+)(\?)?/);
			return match ? (match[1] ?? '') + match[2] + (match[3] ?? '') : p;
		})
		.join(', ');
}

function extractSignaturesFromSource(source: string): Map<string, string> {
	const signatures = new Map<string, string>();

	for (const line of source.split('\n')) {
		const match = line.match(/^\t(\w+)(?:<[^>]*>)?\(([^)]*)\)(?::\s*([^{;]+))?[{;]/);
		if (!match) continue;

		const [, name, params, returnType] = match;
		if (name.startsWith('_') || signatures.has(name)) continue;

		const simplifiedParams = simplifyParams(params);
		const simplifiedReturn = stripGenerics(returnType?.trim() || 'void')
			.replace(/\s+/g, ' ')
			.trim();
		signatures.set(name, `${name}(${simplifiedParams}): ${simplifiedReturn}`);
	}

	return signatures;
}

/** The declaration right after a JSDoc block, up to its `;` or body, as `name(params): Return`. */
function declarationSignature(after: string, name: string): string | undefined {
	const text = after.replace(/^\s*(?:static\s+|export\s+const\s+\w+\s*:.*$)?/, '');
	if (!text.startsWith(name)) return undefined;
	let depth = 0;
	let end = text.length;
	let lastSignificant = '';
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if ('(<['.includes(ch)) depth++;
		else if (')>]'.includes(ch) && text[i - 1] !== '=') depth--;
		else if (ch === '{') {
			if (depth === 0 && !':|&,'.includes(lastSignificant)) {
				end = i;
				break;
			}
			depth++;
		} else if (ch === '}') depth--;
		else if (ch === ';' && depth === 0) {
			end = i;
			break;
		}
		if (!/\s/.test(ch)) lastSignificant = ch;
	}
	const decl = text.slice(0, end).replace(/\s+/g, ' ').trim();
	const open = decl.indexOf('(', name.length);
	if (open < 0) return undefined;
	let d = 0;
	let close = -1;
	for (let i = open; i < decl.length; i++) {
		if (decl[i] === '(') d++;
		else if (decl[i] === ')' && --d === 0) {
			close = i;
			break;
		}
	}
	if (close < 0) return undefined;
	const params = simplifyParams(decl.slice(open + 1, close));
	const rest = decl.slice(close + 1).replace(/^\s*:\s*/, '');
	const returns = stripGenerics(rest)
		.replace(/\bProxied(Async)?LazyCollection\b/g, '$1LazyCollection')
		.replace(/\bCoreCollection\b/g, 'Collection')
		.replace(/\bS\b/g, 'T')
		// A conditional type reads as its two outcomes: `CK extends 'array' ? T[] : Record` → `T[] | Record`
		.replace(/^[\w.]+ extends [^?]+\?\s*(.+?)\s*:\s*(.+)$/, '$1 | $2')
		.replace(/\s+/g, ' ')
		.trim();
	return `${name}(${params})${returns ? `: ${returns}` : ''}`;
}

function parseJSDoc(source: string): MethodDoc[] {
	const methods: MethodDoc[] = [];

	// Find all JSDoc blocks
	const jsdocBlockPattern = /\/\*\*[\s\S]*?\*\//g;
	// Match method definitions: methodName( or static methodName(
	const methodAfterPattern = /^\s*(?:static\s+)?([a-zA-Z_]\w*)\s*[<(]/;
	// Match method file pattern: export const methodNameMethod: MethodDefinition
	const methodFilePattern = /^\s*export\s+const\s+(\w+)Method\s*:/;
	const categoryPattern = /@category\s+(.+)/;
	const groupPattern = /@group\s+(.+)/;

	for (const blockMatch of source.matchAll(jsdocBlockPattern)) {
		const jsdoc = blockMatch[0];
		const jsdocEnd = (blockMatch.index ?? 0) + jsdoc.length;

		// Skip @categoryDescription blocks (they're handled separately)
		if (jsdoc.includes('@categoryDescription')) continue;

		// Skip if no @category
		const categoryMatch = jsdoc.match(categoryPattern);
		if (!categoryMatch) continue;

		// Find the method name after this JSDoc
		const afterJsdoc = source.slice(jsdocEnd, jsdocEnd + 200);

		// Try method file pattern first (export const whenMethod: MethodDefinition)
		let methodMatch = afterJsdoc.match(methodFilePattern);
		let methodName: string;

		if (methodMatch) {
			// Method file: extract name from "whenMethod" -> "when"
			methodName = methodMatch[1];
		} else {
			// Traditional method definition pattern
			methodMatch = afterJsdoc.match(methodAfterPattern);
			if (!methodMatch) continue;
			methodName = methodMatch[1];
		}

		const category = categoryMatch[1].trim();

		// Extract @group
		const groupMatch = jsdoc.match(groupPattern);
		const group = groupMatch ? groupMatch[1].trim() : '';

		// Extract description (all content after /** and before first @tag)
		const descMatch = jsdoc.match(/\/\*\*\s*\n?\s*\*\s*([\s\S]*?)(?=\s*\*\s*@)/);
		let description = descMatch
			? descMatch[1]
					.split('\n')
					.map((line) => line.replace(/^\s*\*\s?/, '')) // Remove leading * from each line
					.join('\n')
					.replace(/\n{3,}/g, '\n\n') // Normalize 3+ blank lines to 2
					.trim()
			: '';

		// Replace self-reference pattern "The `methodName`" with bold instead of code
		// This prevents self-references from looking like clickable links
		const selfRefPattern = new RegExp(`\`${methodName}\``, 'g');
		description = description.replace(selfRefPattern, `**${methodName}**`);

		// Extract examples with prose
		const examples: ExampleBlock[] = [];
		const exampleRegex = /@example\s*([\s\S]*?)(?=\s*\*\s*@|\s*\*\/)/g;
		let pendingProse = '';

		for (const exampleMatch of jsdoc.matchAll(exampleRegex)) {
			const content = exampleMatch[1].replace(/^\s*\*\s?/gm, '').trim();

			if (content) {
				const { block, trailingProse } = parseExampleBlock(content);

				// Prepend any pending prose from the previous example
				if (pendingProse) {
					block.prose = pendingProse + (block.prose ? `\n\n${block.prose}` : '');
				}

				examples.push(block);
				pendingProse = trailingProse;
			}
		}

		// If there's trailing prose after the last example, add it as a prose-only block
		// (This would be unusual but handle it gracefully)
		if (pendingProse) {
			// Just ignore trailing prose after last example, or add to description
		}

		// Transform example prose to remove hedging
		for (const example of examples) {
			if (example.prose) {
				example.prose = example.prose
					.replace(/You may also pass/g, 'Pass')
					.replace(/you may also pass/g, 'pass')
					.replace(/You may also call/g, 'Call')
					.replace(/you may also call/g, 'call')
					.replace(/You may also/g, 'Also')
					.replace(/you may also/g, 'also')
					.replace(/You may pass/g, 'Pass')
					.replace(/you may pass/g, 'pass')
					.replace(/You may optionally pass/g, 'Optionally, pass')
					.replace(/You may specify/g, 'Specify')
					.replace(/You may chain/g, 'Chain');
			}
		}

		// Extract @see references
		const see = parseSeeRefs(jsdoc);

		methods.push({
			name: methodName,
			signature: declarationSignature(source.slice(jsdocEnd, jsdocEnd + 2000), methodName),
			category,
			group,
			description,
			examples,
			see,
		});
	}

	return methods;
}

interface GroupedMethods {
	group: string;
	methods: MethodDoc[];
}

// The topics on each reference page, in reading order. A method's topic is its `@group` tag in src/core/api.ts.
const GROUP_ORDER: Record<string, string[]> = {
	creating: ['From values', 'Back to plain values'],
	finding: ['First and last', 'By key', 'By position', 'Keys and values', 'As plain values'],
	filtering: ['By callback', 'By key and value', 'By key', 'By position', 'By uniqueness', 'Testing for a value'],
	transforming: [
		'Generating items',
		'Mapping',
		'Reshaping',
		'Adding and removing items',
		'Looping',
		'Branching',
		'Passing the collection on',
		'Debugging',
	],
	grouping: ['By key or callback', 'Into chunks'],
	aggregating: ['Counting and summing', 'Averages and extremes', 'Reducing', 'Joining into a string'],
	sorting: ['By value', 'By key', 'Reordering'],
	combining: ['Merging', 'Pairing', 'Differences', 'Intersections'],
	checking: ['Values', 'Keys', 'Size', 'Every item'],
};

function groupMethods(methods: MethodDoc[], category: string): GroupedMethods[] {
	const groups = new Map<string, MethodDoc[]>();
	const ungrouped: MethodDoc[] = [];

	for (const method of methods) {
		if (method.group) {
			const existing = groups.get(method.group) || [];
			existing.push(method);
			groups.set(method.group, existing);
		} else {
			ungrouped.push(method);
		}
	}

	// Sort groups by defined order, then alphabetically for undefined groups
	const order = GROUP_ORDER[category] || [];
	const sorted = Array.from(groups.entries()).sort(([a], [b]) => {
		const aIdx = order.indexOf(a);
		const bIdx = order.indexOf(b);
		if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
		if (aIdx !== -1) return -1;
		if (bIdx !== -1) return 1;
		return a.localeCompare(b);
	});

	const result = sorted.map(([group, methods]) => ({ group, methods }));

	// Add ungrouped methods at the end with empty group name
	if (ungrouped.length > 0) {
		result.push({ group: '', methods: ungrouped });
	}

	return result;
}

/** The first sentence of a description, on one line. */
function firstSentence(text: string): string {
	const flat = text.replace(/\s*\n\s*/g, ' ').trim();
	const end = flat.search(/[.:](\s|$)/);
	return (end < 0 ? flat : flat.slice(0, end + 1)).replace(/:$/, '.');
}

/** JSDoc examples indent chains by four spaces; the docs use two. */
function twoSpaceIndent(code: string): string {
	return code.replace(/^( {4})+/gm, (indent) => ' '.repeat(indent.length / 2));
}

function generateGuidePage(
	filename: string,
	methods: MethodDoc[],
	categoryDescriptions: CategoryDescription[],
	methodToFile: Map<string, string>,
	signatures: Map<string, string>,
): string {
	const title = CATEGORY_TITLES[filename] || filename.charAt(0).toUpperCase() + filename.slice(1);
	const catDesc = categoryDescriptions.find((d) => d.category.toLowerCase() === title.toLowerCase());
	const summary = (catDesc?.description ?? '').split('\n')[0].replace(/"/g, "'");

	const lines: string[] = [
		'---',
		`title: ${title}`,
		...(summary ? [`description: "${summary}"`] : []),
		'source: src/core/api.ts',
		'---',
		'',
		'<!-- Generated from the JSDoc in src/core/api.ts by `bun run docs:guides`. Edit the JSDoc, not this file. -->',
		'',
		`# ${title}`,
		'',
	];

	if (catDesc) lines.push(catDesc.description, '');

	// Every method on the page at a glance, by topic: its name, and the first sentence of its description.
	// What a method returns shows only when it isn't a collection; that is the exception worth seeing.
	for (const { group, methods: items } of groupMethods(methods, filename)) {
		lines.push('<!-- ct:summary -->', '', `| ${group || 'Other'} | |`, '| --- | --- |');
		for (const method of items) {
			const returns = method.signature?.match(/\): (.+)$/)?.[1] ?? '';
			const shown =
				returns && !/^(Collection|LazyCollection|this)$/.test(returns) ? ` → \`${returns.replace(/\|/g, '\\|')}\`` : '';
			lines.push(
				`| [\`${method.name}\`](#${method.name.toLowerCase()})${shown} | ${firstSentence(method.description).replace(/\|/g, '\\|')} |`,
			);
		}
		lines.push('');
	}

	for (const { group, methods: items } of groupMethods(methods, filename)) {
		if (group) lines.push(`## ${group}`, '');

		for (const method of items) {
			// The directive turns the heading and everything up to the next method into a method entry.
			const signature = (method.signature ?? signatures.get(method.name))?.replace(/"/g, "'").replace(/--/g, '-');
			lines.push(
				signature ? `<!-- ct:method signature="${signature}" -->` : '<!-- ct:method -->',
				'',
				`### ${method.name}()`,
				'',
			);

			if (method.description) lines.push(method.description, '');

			for (const example of method.examples) {
				if (example.prose) lines.push(example.prose, '');
				if (example.code) lines.push('```ts', twoSpaceIndent(example.code), '```', '');
			}

			// Related methods as prose, the two most relevant
			if (method.see.length > 0) {
				const refs = collect(method.see)
					.take(2)
					.map((s) => {
						const targetFile = methodToFile.get(s.method);
						const anchor = s.method.toLowerCase();
						const link =
							targetFile === filename
								? `[\`${s.method}\`](#${anchor})`
								: `[\`${s.method}\`](/reference/${targetFile}#${anchor})`;
						if (s.description) {
							const desc = s.description.charAt(0).toLowerCase() + s.description.slice(1);
							return `To ${desc}, use ${link}.`;
						}
						return `See also ${link}.`;
					})
					.join(' ');
				lines.push(refs, '');
			}
		}
	}

	return `${lines
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.trimEnd()}\n`;
}

// Main
const SOURCES = ['src/core/api.ts', 'src/core/Collection.ts', 'src/core/LazyCollection.ts'];
const sourceCode = SOURCES.map((file) => fs.readFileSync(file, 'utf-8')).join('\n');

const methodMap = new Map<string, MethodDoc>();
for (const m of parseJSDoc(sourceCode)) {
	if (!methodMap.has(m.name)) methodMap.set(m.name, m);
}

const methods = Array.from(methodMap.values());
const categoryDescriptions = parseCategoryDescriptions(sourceCode);
const signatures = extractSignaturesFromSource(sourceCode);

console.log(`Found ${methods.length} documented methods in ${SOURCES.join(', ')}`);
console.log(`Extracted ${signatures.size} method signatures`);

// Build method → filename lookup for cross-page links
const methodToFile = new Map<string, string>();
for (const method of methods) {
	const file = CATEGORY_MAP[method.category] || 'other';
	methodToFile.set(method.name, file);
}

// Group by target file
const byFile = new Map<string, MethodDoc[]>();
for (const method of methods) {
	const file = CATEGORY_MAP[method.category] || 'other';
	const existing = byFile.get(file) || [];
	existing.push(method);
	byFile.set(file, existing);
}

// Generate files
const outDir = 'docs/reference';
fs.mkdirSync(outDir, { recursive: true });
for (const [filename, fileMethods] of byFile) {
	if (filename === 'other') continue;

	const content = generateGuidePage(filename, fileMethods, categoryDescriptions, methodToFile, signatures);
	const outPath = path.join(outDir, `${filename}.md`);

	console.log(`Writing ${outPath} (${fileMethods.length} methods)`);
	fs.writeFileSync(outPath, content);
}

// Generate methods.json for search index
const searchData: MethodSearchData[] = methods.map((m) => ({
	name: m.name,
	category: CATEGORY_MAP[m.category] || 'other',
	description: m.description.slice(0, 500),
	signature: m.signature ?? signatures.get(m.name) ?? `${m.name}()`,
}));

const methodsJsonPath = 'docs/.vitepress/theme/data/methods.json';
fs.writeFileSync(methodsJsonPath, JSON.stringify(searchData, null, '\t'));
console.log(`Written ${methodsJsonPath} (${searchData.length} methods)`);

console.log('Done!');
