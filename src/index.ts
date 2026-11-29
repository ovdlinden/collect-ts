/**
 * collect-ts: Laravel Collections for TypeScript.
 *
 * The main entry attaches every method. For tree-shaken builds with only the
 * methods you use, import createCollection from 'collect-ts/core'.
 */

export type {
	AsyncCollectFunction,
	CollectFunction,
	CollectionConstructor,
	CollectionMacros,
	CollectionMethods,
	LazyCollectFunction,
	ProxiedArrayCollection,
	ProxiedCollection,
} from '#core/api.ts';
export { Collection } from '#core/api.ts';
export { collect, toArray } from '#core/collect.ts';
export type {
	AsyncCollectionMacros,
	AsyncGeneratorFactory,
	GeneratorFactory,
	LazyCollectionMacros,
	ProxiedAsyncLazyCollection,
	ProxiedLazyCollection,
} from '#core/LazyCollection.ts';
export { AsyncLazyCollection, isAsyncLazyCollection, isLazyCollection, LazyCollection } from '#core/LazyCollection.ts';
export { wrapWithProxy } from '#core/proxy.ts';
export type {
	Arrayable,
	Collapse,
	Collectable,
	CollectInput,
	CollectionKey,
	CollectionKind,
	CollectionLike,
	CollectionParam,
	FlattenDepth,
	Path,
	PathValue,
	ValueRetriever,
	WhereOperator,
} from '#core/types.ts';
export { COLLECTION_BRAND, isCollection } from '#core/types.ts';
export {
	InvalidArgumentException,
	ItemNotFoundException,
	MultipleItemsFoundException,
	UnexpectedValueException,
} from '#exceptions';
export { type CollectedState, collectState } from '#helpers/collectState.ts';
export { WithCollection } from '#methods/with.ts';
export { LARAVEL_COLLECTION_VERSION, VERSION } from './version.ts';
