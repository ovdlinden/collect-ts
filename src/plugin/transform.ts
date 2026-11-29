/**
 * AST-based transform for tree-shakeable Collection imports.
 *
 * Transforms:
 *   import { collect } from 'collect-ts';
 *   collect(users).filter().map().groupBy();
 *
 * Into:
 *   import { createCollection } from 'collect-ts/core';
 *   import { filterMethod } from 'collect-ts/methods/filter';
 *   import { mapMethod } from 'collect-ts/methods/map';
 *   import { groupByMethod } from 'collect-ts/methods/groupBy';
 *   const collect = createCollection([filterMethod, mapMethod, groupByMethod]);
 *   collect(users).filter().map().groupBy();
 */

import * as acorn from 'acorn';
import { CHAINABLE_METHODS, CORE_METHODS, METHOD_MODULES } from './methodModules.ts';

export interface TransformOptions {
	/** Package name to transform (default: 'collect-ts') */
	packageName?: string;
	/** Whether to include source maps */
	sourcemap?: boolean;
}

export interface TransformResult {
	code: string;
	map?: unknown;
	/** Methods that were detected and will be tree-shaken */
	usedMethods: string[];
}

type AcornNode = acorn.Node & {
	type: string;
	body?: AcornNode[];
	expression?: AcornNode;
	source?: { value: string };
	specifiers?: Array<{
		type: string;
		imported?: { name: string };
		local?: { name: string };
	}>;
	callee?: AcornNode;
	object?: AcornNode;
	property?: { name: string };
	name?: string;
	arguments?: AcornNode[];
};

/**
 * Transform source code to use tree-shakeable imports.
 * Uses acorn for accurate AST-based detection.
 */
export function transform(code: string, options: TransformOptions = {}): TransformResult | null {
	const packageName = options.packageName ?? 'collect-ts';

	let ast: AcornNode;
	try {
		ast = acorn.parse(code, {
			ecmaVersion: 'latest',
			sourceType: 'module',
		}) as AcornNode;
	} catch {
		return null;
	}

	// Find the collect identifier from imports
	const collectIdentifier = findCollectImport(ast, packageName);
	if (!collectIdentifier) {
		return null;
	}

	// Only transform when every collection is consumed inside its own chain: a
	// tree-shaken collection has just the methods this file calls on it.
	if (collectionEscapes(ast, collectIdentifier)) {
		return null;
	}

	// Find all method calls on collect() results
	const { methods: usedMethods, unknown } = findUsedMethods(ast, collectIdentifier);
	if (usedMethods.size === 0 || unknown.size > 0) {
		return null;
	}

	// Generate the transformed code
	const transformedCode = rewriteImports(code, packageName, usedMethods);

	return {
		code: transformedCode,
		usedMethods: Array.from(usedMethods),
	};
}

/**
 * Find the local identifier for 'collect' imported from the package.
 * Handles: import { collect } from 'collect-ts'
 *          import { collect as c } from 'collect-ts'
 */
function findCollectImport(ast: AcornNode, packageName: string): string | null {
	for (const node of ast.body ?? []) {
		if (node.type !== 'ImportDeclaration') continue;
		if (node.source?.value !== packageName) continue;

		for (const specifier of node.specifiers ?? []) {
			if (specifier.type !== 'ImportSpecifier') continue;
			const importedName = specifier.imported?.name;
			if (importedName === 'collect') {
				return specifier.local?.name ?? 'collect';
			}
		}
	}
	return null;
}

/**
 * Find all Collection methods used on collect() call chains.
 * Detects methods both on direct chains and within callback arguments.
 */
function findUsedMethods(ast: AcornNode, collectIdentifier: string): { methods: Set<string>; unknown: Set<string> } {
	const methods = new Set<string>();
	const unknownMethods = new Set<string>();

	function isCollectCall(node: AcornNode): boolean {
		return (
			node.type === 'CallExpression' && node.callee?.type === 'Identifier' && node.callee.name === collectIdentifier
		);
	}

	function chainLeadsToCollect(node: AcornNode | undefined): boolean {
		if (!node) return false;
		if (isCollectCall(node)) return true;
		if (node.type === 'CallExpression' && node.callee?.type === 'MemberExpression') {
			return chainLeadsToCollect(node.callee.object as AcornNode);
		}
		return false;
	}

	function collectMethodsFromChain(node: AcornNode, inCollectContext: boolean): void {
		if (node.type !== 'CallExpression') return;

		const callee = node.callee;
		if (!callee) return;

		if (callee.type === 'MemberExpression' && callee.property?.name) {
			const methodName = callee.property.name;
			const isOnCollectChain = chainLeadsToCollect(callee.object);

			if (isOnCollectChain || inCollectContext) {
				if (Object.hasOwn(METHOD_MODULES, methodName)) {
					methods.add(methodName);
				} else if (isOnCollectChain && !CORE_METHODS.has(methodName)) {
					// A macro or unknown method: a tree-shaken collection would not have it
					unknownMethods.add(methodName);
				}
			}

			// If this is on a collect chain, scan callback arguments for nested Collection methods
			if (isOnCollectChain && node.arguments) {
				for (const arg of node.arguments) {
					if (arg.type === 'ArrowFunctionExpression' || arg.type === 'FunctionExpression') {
						scanForMethodCalls(arg, true);
					}
				}
			}

			collectMethodsFromChain(callee.object as AcornNode, inCollectContext);
		}
	}

	function scanForMethodCalls(node: AcornNode, inCollectContext: boolean): void {
		if (node.type === 'CallExpression') {
			collectMethodsFromChain(node, inCollectContext);
		}

		for (const key in node) {
			const child = (node as unknown as Record<string, unknown>)[key];
			if (child && typeof child === 'object') {
				if (Array.isArray(child)) {
					for (const item of child) {
						if (item && typeof item === 'object' && 'type' in item) {
							scanForMethodCalls(item as AcornNode, inCollectContext);
						}
					}
				} else if ('type' in child) {
					scanForMethodCalls(child as AcornNode, inCollectContext);
				}
			}
		}
	}

	function visit(node: AcornNode): void {
		if (node.type === 'CallExpression') {
			collectMethodsFromChain(node, false);
		}

		for (const key in node) {
			const child = (node as unknown as Record<string, unknown>)[key];
			if (child && typeof child === 'object') {
				if (Array.isArray(child)) {
					for (const item of child) {
						if (item && typeof item === 'object' && 'type' in item) {
							visit(item as AcornNode);
						}
					}
				} else if ('type' in child) {
					visit(child as AcornNode);
				}
			}
		}
	}

	visit(ast);
	return { methods, unknown: unknownMethods };
}

/**
 * Whether a collection from collect() can outlive its chain: stored, returned or
 * passed on while still a collection, so methods could be called on it elsewhere.
 * A chain is safe when it is a discarded statement or ends in a method that
 * returns a plain value.
 */
function collectionEscapes(ast: AcornNode, collectIdentifier: string): boolean {
	const parents = new Map<AcornNode, AcornNode>();
	const calls: AcornNode[] = [];

	function index(node: AcornNode): void {
		if (
			node.type === 'CallExpression' &&
			node.callee?.type === 'Identifier' &&
			node.callee.name === collectIdentifier
		) {
			calls.push(node);
		}
		for (const key in node) {
			const child = (node as unknown as Record<string, unknown>)[key];
			for (const item of Array.isArray(child) ? child : [child]) {
				if (item && typeof item === 'object' && 'type' in item) {
					parents.set(item as AcornNode, node);
					index(item as AcornNode);
				}
			}
		}
	}
	index(ast);

	return calls.some((call) => {
		let node = call;
		let returnsCollection = true;
		for (;;) {
			const member = parents.get(node);
			const outer = member && parents.get(member);
			if (member?.type !== 'MemberExpression' || member.object !== node) break;
			// Property access without a call (higher-order proxy, length, ...): can't follow it
			if (outer?.type !== 'CallExpression' || outer.callee !== member) return true;
			const name = member.property?.name ?? '';
			returnsCollection = CHAINABLE_METHODS.has(name);
			node = outer;
		}
		return returnsCollection && parents.get(node)?.type !== 'ExpressionStatement';
	});
}

/**
 * Rewrite the imports to use modular imports.
 */
function rewriteImports(code: string, packageName: string, usedMethods: Set<string>): string {
	// Build the new import statements
	const imports: string[] = [];
	imports.push(`import { createCollection } from '${packageName}/core';`);

	// One named import per module (e.g. sortBy and sortByDesc share a module)
	const byModule = new Map<string, string[]>();
	const sorted = [...usedMethods].sort();
	for (const method of sorted) {
		const moduleName = METHOD_MODULES[method];
		const names = byModule.get(moduleName) ?? [];
		names.push(`${method}Method`);
		byModule.set(moduleName, names);
	}
	for (const [moduleName, names] of [...byModule].sort(([a], [b]) => a.localeCompare(b))) {
		imports.push(`import { ${names.join(', ')} } from '${packageName}/methods/${moduleName}';`);
	}

	// Build the createCollection call
	const methodList = sorted.map((m) => `${m}Method`).join(', ');
	const collectDecl = `const collect = createCollection([${methodList}]);`;

	// Replace the original import
	const importRegex = new RegExp(
		`import\\s*\\{[^}]*\\bcollect\\b[^}]*\\}\\s*from\\s*['"]${escapeRegex(packageName)}['"]\\s*;?`,
	);

	const newImportBlock = `${imports.join('\n')}\n${collectDecl}`;

	return code.replace(importRegex, newImportBlock);
}

function escapeRegex(str: string): string {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check if a file should be transformed.
 */
export function shouldTransform(id: string): boolean {
	return /\.[jt]sx?$/.test(id) && !id.includes('node_modules');
}
