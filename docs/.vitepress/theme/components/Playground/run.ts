import { parse } from 'acorn';
import { parse as looseParse } from 'acorn-loose';
import * as lib from 'collect-ts';
import { transform } from 'sucrase';
import { formatResult } from './format.ts';

/**
 * Evaluates the code in a sloppy-mode function so `with` can put every export of
 * collect-ts in scope. Direct eval keeps `const`/`let` local to each run, so
 * running the same snippet twice never redeclares anything.
 */
const evaluate = new Function('__scope', '__code', 'with (__scope) { return eval(__code); }') as (
	scope: object,
	code: string,
) => unknown;

/**
 * Runs a TypeScript snippet like a REPL and returns the value of its last
 * statement. Imports are dropped: everything collect-ts exports is in scope.
 */
export function runSnippet(code: string): unknown {
	const withoutImports = code.replace(/^\s*import\s[^;]*?from\s*['"][^'"]+['"];?\s*$/gm, '');
	const js = transform(withoutImports, { transforms: ['typescript'] }).code;
	return evaluate(lib, transformForRepl(js));
}

/** Formats a result in the docs' `// →` style. */
export function formatSnippetResult(value: unknown): string {
	return formatResult(value, lib.isCollection);
}

/**
 * Makes eval return what a REPL would show:
 * - a trailing variable declaration returns the variable's value
 * - a trailing `{ ... }` that is an object literal is not parsed as a block
 */
function transformForRepl(code: string): string {
	const ast = looseParse(code, { ecmaVersion: 'latest' });
	const lastStmt = ast.body[ast.body.length - 1];
	if (!lastStmt) return code;

	if (lastStmt.type === 'VariableDeclaration') {
		const lastDecl = lastStmt.declarations[lastStmt.declarations.length - 1];
		if (lastDecl?.id.type === 'Identifier') return `${code}\n${lastDecl.id.name}`;
	}

	if (lastStmt.type === 'BlockStatement') {
		const wrapped = `(${code.slice(lastStmt.start, lastStmt.end)})`;
		try {
			const expr = parse(wrapped, { ecmaVersion: 'latest' }).body[0];
			if (expr?.type === 'ExpressionStatement' && expr.expression.type === 'ObjectExpression') {
				// The semicolon stops `x = 1\n({ a })` from parsing as a call
				return `${code.slice(0, lastStmt.start).trimEnd()};\n${wrapped}`;
			}
		} catch {
			// Not an object literal
		}
	}

	return code;
}
