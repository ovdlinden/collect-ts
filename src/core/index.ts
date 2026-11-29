/**
 * Core module - minimal Collection infrastructure for tree-shaking.
 *
 * @example
 * import { createCollection, CoreCollection } from 'collect-ts/core';
 * import { filterMethod } from 'collect-ts/methods/filter';
 *
 * const collect = createCollection([filterMethod]);
 */

// Core Collection
export { CoreCollection, collectionMacros } from './Collection.ts';
// Factory
export { createCollection, extendCollection, type MethodDefinition } from './createCollection.ts';
// LazyCollection
export {
	type AsyncCollectionMacros,
	type AsyncGeneratorFactory,
	AsyncLazyCollection,
	asyncLazy,
	asyncStatics,
	type GeneratorFactory,
	isAsyncLazyCollection,
	isLazyCollection,
	LazyCollection,
	type LazyCollectionMacros,
	lazy as lazyFn,
	lazyStatics,
	type ProxiedAsyncLazyCollection,
	type ProxiedLazyCollection,
	setCollectFn,
	wrapAsync,
	wrapLazy,
} from './LazyCollection.ts';
// Method dispatch system
export {
	DISPATCH,
	hasDispatch,
	type LazyTransform,
	lazy,
	queue,
	type TaggedFunction,
	terminal,
	trait,
} from './method.ts';
// Pipeline
export { allOpsCompilable, chooseExecutionMode, type ExecutionMode, type Operation, runPipeline } from './pipeline.ts';
// Proxy
export { wrapWithProxy } from './proxy.ts';
// Types
export {
	type Arrayable,
	COLLECTION_BRAND,
	type Collapse,
	type Collectable,
	type CollectInput,
	type CollectionKey,
	type CollectionKind,
	type CollectionLike,
	type CollectionParam,
	type FlattenDepth,
	isCollection,
	isPlainObject,
	type Path,
	type PathValue,
	type ValueRetriever,
	type WhereOperator,
} from './types.ts';
// Utils
export { dataGet, operatorForWhere, toGroupKey, useAsCallable, valueRetriever } from './utils.ts';
