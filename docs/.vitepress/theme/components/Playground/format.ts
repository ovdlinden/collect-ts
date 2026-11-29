/**
 * Renders a result the way the docs write it under `// →`: collections show
 * their items, strings use single quotes, class instances show their name.
 * Shared by the live code blocks and scripts/docs/check-examples.ts.
 */
export function formatResult(value: unknown, isCollection: (value: unknown) => boolean, depth = 0): string {
	const format = (v: unknown) => formatResult(v, isCollection, depth + 1);
	if (depth > 6) return '…';
	if (isCollection(value)) return format((value as { all(): unknown }).all());
	if (Array.isArray(value)) return `[${value.map(format).join(', ')}]`;
	if (value instanceof Map) return `Map ${format(Object.fromEntries(value))}`;
	if (value && typeof value === 'object') {
		const proto = Object.getPrototypeOf(value);
		if (proto !== Object.prototype && proto !== null) return value.constructor?.name ?? 'Object';
		const entries = Object.entries(value).map(
			([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${format(v)}`,
		);
		return entries.length ? `{ ${entries.join(', ')} }` : '{}';
	}
	if (typeof value === 'string') return `'${value}'`;
	if (typeof value === 'function') return '[Function]';
	return String(value);
}

const OUTPUT_TOKEN =
	/('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")(?=\s*:)|([A-Za-z_$][\w$]*)(?=\s*:)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\bNaN\b|-?\bInfinity\b)|\b(true|false)\b|\b(null|undefined)\b|([[\]{}])|(,)|(:)/g;
const TOKEN_CLASSES = [
	'json-key',
	'json-key',
	'json-string',
	'json-number',
	'json-boolean',
	'json-null',
	'json-bracket',
	'json-comma',
	'json-colon',
];
const NOTE = /\s+(\([A-Za-z][^()]*(?:\([^()]*\)[^()]*)*\))\s*$/;

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Colors an output written in the docs' `// →` style (keys, strings, numbers,
 * booleans, brackets). A trailing note in parentheses is shown muted.
 */
export function highlightOutput(text: string): string {
	return text
		.split('\n')
		.map((line) => {
			const note = NOTE.exec(line);
			const value = note ? line.slice(0, note.index) : line;
			// A result written in words ("current timestamp") describes the value; show it as a note.
			const words = value.trim();
			if (/^[A-Za-z][A-Za-z ,-]*$/.test(words) && !/^(true|false|null|undefined|NaN|-?Infinity)$/.test(words)) {
				return `<span class="json-note">${escapeHtml(line)}</span>`;
			}
			let html = '';
			let last = 0;
			for (const match of value.matchAll(OUTPUT_TOKEN)) {
				html += escapeHtml(value.slice(last, match.index));
				const group = match.slice(1).findIndex((part) => part !== undefined);
				html += `<span class="${TOKEN_CLASSES[group]}">${escapeHtml(match[0])}</span>`;
				last = match.index + match[0].length;
			}
			html += escapeHtml(value.slice(last));
			return note ? `${html} <span class="json-note">${escapeHtml(note[1])}</span>` : html;
		})
		.join('\n');
}
