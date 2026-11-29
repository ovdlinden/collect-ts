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
} from './core/api.js';
export { Collection } from './core/api.js';
export { collect, toArray } from './core/collect.js';
export type {
	AsyncCollectionMacros,
	AsyncGeneratorFactory,
	GeneratorFactory,
	ProxiedAsyncLazyCollection,
	ProxiedLazyCollection,
} from './core/LazyCollection.js';
export { AsyncLazyCollection, isAsyncLazyCollection, isLazyCollection, LazyCollection } from './core/LazyCollection.js';
export { wrapWithProxy } from './core/proxy.js';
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
} from './core/types.js';
export { COLLECTION_BRAND, isCollection } from './core/types.js';
export {
	InvalidArgumentException,
	ItemNotFoundException,
	MultipleItemsFoundException,
	UnexpectedValueException,
} from './exceptions/index.js';
export { type CollectedState, collectState } from './helpers/collectState.js';
export { WithCollection } from './methods/with.js';
export { LARAVEL_COLLECTION_VERSION, VERSION } from './version.js';
