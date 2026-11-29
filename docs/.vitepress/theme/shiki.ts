import type { ThemeRegistration } from 'shiki';
import { color, type Mode } from './tokens.ts';

/**
 * The code themes, built from the syntax tokens. Static blocks (VitePress) and
 * the editor (Monaco through @shikijs/monaco) use the same two themes, so code
 * looks the same before and after you click into it.
 */
function relay(mode: Mode): ThemeRegistration {
	const c = (token: keyof typeof color) => color[token][mode];
	return {
		name: `relay-${mode}`,
		type: mode,
		colors: {
			'editor.background': c('code'),
			'editor.foreground': c('ink'),
		},
		settings: [
			{ settings: { foreground: c('ink'), background: c('code') } },
			{
				scope: ['comment', 'punctuation.definition.comment'],
				settings: { foreground: c('synComment'), fontStyle: '' },
			},
			{
				scope: [
					'keyword',
					'storage',
					'storage.type',
					'storage.modifier',
					'keyword.control',
					'keyword.operator.new',
					'keyword.operator.expression',
					'constant.language',
					'variable.language',
				],
				settings: { foreground: c('synKeyword') },
			},
			{
				scope: ['entity.name.function', 'support.function', 'meta.function-call entity.name.function'],
				settings: { foreground: c('synFunction') },
			},
			{
				scope: ['string', 'string.template', 'punctuation.definition.string'],
				settings: { foreground: c('synString') },
			},
			{ scope: ['constant.numeric', 'constant.character.escape'], settings: { foreground: c('synNumber') } },
			{
				scope: [
					'entity.name.type',
					'entity.name.class',
					'support.type',
					'support.class',
					'entity.other.inherited-class',
					'meta.type.parameters entity.name.type',
				],
				settings: { foreground: c('synType') },
			},
			{
				scope: ['punctuation', 'meta.brace', 'keyword.operator', 'meta.type.annotation punctuation'],
				settings: { foreground: c('synPunct') },
			},
			{
				scope: ['variable', 'variable.other.property', 'meta.object-literal.key', 'support.variable.property'],
				settings: { foreground: c('ink') },
			},
			// Shell, JSON and config files
			{ scope: ['support.type.property-name', 'entity.name.tag'], settings: { foreground: c('synFunction') } },
			{ scope: ['markup.inserted'], settings: { foreground: c('positive') } },
			{ scope: ['markup.deleted'], settings: { foreground: c('negative') } },
		],
	};
}

export const relayLight: ThemeRegistration = relay('light');
export const relayDark: ThemeRegistration = relay('dark');
