/**
 * Method definitions barrel export.
 * For tree-shaking, import individual methods instead.
 */

import type { MethodDefinition } from '#core';

// Phase 2: Additional migrated methods
export { addMethod, unshiftMethod } from './add.ts';
export { afterMethod, beforeMethod } from './afterBefore.ts';
// New method exports
export { allMethod, toArrayMethod } from './all.ts';
// Category A: Standalone + Method
export { averageMethod, avg, avgMethod } from './avg.ts';
export { chunk, chunkMethod } from './chunk.ts';
export { chunkWhileMethod, collapseWithKeysMethod } from './chunkWhile.ts';
export { collapse, collapseMethod } from './collapse.ts';
export { collectMethod, toBaseMethod } from './collectMethod.ts';
export { combineMethod, unionMethod, zipMethod } from './combine.ts';
export { concat, concatMethod } from './concat.ts';
export { contains, containsMethod } from './contains.ts';
export { containsOneItemMethod, containsStrictMethod, doesntContainMethod } from './containsOneItem.ts';
export { count, countBy, countByMethod, countMethod } from './count.ts';
export { crossJoinMethod, multiplyMethod } from './crossJoin.ts';
export {
	diffAssocMethod,
	diffAssocUsingMethod,
	diffKeysMethod,
	diffKeysUsingMethod,
	diffMethod,
	diffUsingMethod,
} from './diff.ts';
export { dotMethod, undotMethod } from './dot.ts';
export { ddMethod, dumpMethod } from './dump.ts';
export { doesntContainStrictMethod, duplicatesMethod } from './duplicates.ts';
export { duplicatesStrictMethod } from './duplicatesStrict.ts';
// Category B: Method only
export { eachMethod } from './each.ts';
export { eachSpreadMethod } from './eachSpread.ts';
export { ensureMethod } from './ensure.ts';
export { every, everyMethod } from './every.ts';
export { except, exceptMethod } from './except.ts';
export { filter, filterMethod } from './filter.ts';
export { first, firstMethod } from './first.ts';
export { firstOrFailMethod, firstWhereMethod, soleMethod } from './firstWhere.ts';
export { flatMap, flatMapMethod } from './flatMap.ts';
export { flatten, flattenMethod } from './flatten.ts';
export { flip, flipMethod } from './flip.ts';
export { getMethod } from './get.ts';
export { getOrPutMethod, selectMethod } from './getOrPut.ts';
export { groupBy, groupByMethod } from './groupBy.ts';
export { hasAnyMethod, hasMethod } from './has.ts';
export { hasManyMethod, hasSoleMethod } from './hasSole.ts';
export {
	intersectAssocMethod,
	intersectAssocUsingMethod,
	intersectByKeysMethod,
	intersectMethod,
	intersectUsingMethod,
} from './intersect.ts';
export { isEmptyMethod, isNotEmptyMethod } from './isEmpty.ts';
export { implodeMethod, join, joinMethod } from './join.ts';
export { keyBy, keyByMethod } from './keyBy.ts';
export { keys, keysMethod } from './keys.ts';
export { last, lastMethod } from './last.ts';
export { lazyFirstMethod, lazyMethod } from './lazy.ts';
export { map, mapMethod } from './map.ts';
export { mapIntoMethod, mapSpreadMethod, mapWithKeysMethod } from './mapInto.ts';
export { mapToDictionaryMethod, mapToGroupsMethod, mapWithKeyMethod } from './mapVariants.ts';
export { max, maxMethod } from './max.ts';
export { medianMethod, modeMethod } from './median.ts';
export { merge, mergeMethod } from './merge.ts';
export { mergeRecursiveMethod } from './mergeRecursive.ts';
export { min, minMethod } from './min.ts';
export { offsetExistsMethod, offsetGetMethod, offsetSetMethod, offsetUnsetMethod } from './offset.ts';
export { only, onlyMethod } from './only.ts';
export { padMethod, spliceMethod } from './pad.ts';
export { partition, partitionMethod } from './partition.ts';
export { percentageMethod } from './percentage.ts';
export { pipeIntoMethod, pipeMethod, pipeThroughMethod } from './pipe.ts';
export { pluck, pluckMethod } from './pluck.ts';
export { popMethod, shiftMethod } from './pop.ts';
export { forgetMethod, pullMethod } from './pull.ts';
export { prependMethod, pushMethod, putMethod } from './put.ts';
export { nthMethod, randomMethod } from './random.ts';
export { reduce, reduceMethod } from './reduce.ts';
export { reduceIntoMethod, reduceSpreadMethod, reduceWithKeysMethod } from './reduceVariants.ts';
export { reject, rejectMethod } from './reject.ts';
// Phase 3: Final method migrations
export { replaceMethod, replaceRecursiveMethod } from './replace.ts';
export { reverse, reverseMethod } from './reverse.ts';
export { searchMethod, valueMethod } from './search.ts';
export { shuffle, shuffleMethod } from './shuffle.ts';
export { skip, skipMethod } from './skip.ts';
export { skipUntilMethod, skipWhileMethod, takeUntilMethod, takeWhileMethod } from './skipTake.ts';
export { slice, sliceMethod } from './slice.ts';
export { forPageMethod, slidingMethod } from './sliding.ts';
export { some, someMethod } from './some.ts';
export { sortDescMethod, sortKeysDescMethod, sortKeysMethod, sortKeysUsingMethod, sortMethod } from './sort.ts';
export { sortBy, sortByDescMethod, sortByMethod } from './sortBy.ts';
export { splitInMethod, splitMethod } from './split.ts';
export { sum, sumMethod } from './sum.ts';
export { take, takeMethod } from './take.ts';
export { tapMethod } from './tap.ts';
export { toJsonMethod, toPrettyJsonMethod, toStringMethod } from './toJson.ts';
export { transformMethod } from './transform.ts';
export { unique, uniqueMethod } from './unique.ts';
export { uniqueStrictMethod } from './uniqueStrict.ts';
export { values, valuesMethod } from './values.ts';
export {
	unlessEmptyMethod,
	unlessMethod,
	unlessNotEmptyMethod,
	whenEmptyMethod,
	whenMethod,
	whenNotEmptyMethod,
} from './when.ts';
export { where, whereMethod, whereStrictMethod } from './where.ts';
export { whereBetweenMethod } from './whereBetween.ts';
export { whereIn, whereInMethod, whereNotIn, whereNotInMethod } from './whereIn.ts';
export { whereInStrictMethod, whereInstanceOfMethod, whereNotInStrictMethod } from './whereInstance.ts';
export { whereNotBetweenMethod } from './whereNotBetween.ts';
export { whereNotNullMethod, whereNullMethod } from './whereNull.ts';
export { WithCollection, withMethod } from './with.ts';

// Phase 2 imports
import { addMethod, unshiftMethod } from './add.ts';
import { afterMethod, beforeMethod } from './afterBefore.ts';
// New method imports
import { allMethod, toArrayMethod } from './all.ts';
// All method definitions for full builds
import { averageMethod, avgMethod } from './avg.ts';
import { chunkMethod } from './chunk.ts';
import { chunkWhileMethod, collapseWithKeysMethod } from './chunkWhile.ts';
import { collapseMethod } from './collapse.ts';
import { collectMethod, toBaseMethod } from './collectMethod.ts';
import { combineMethod, unionMethod, zipMethod } from './combine.ts';
import { concatMethod } from './concat.ts';
import { containsMethod } from './contains.ts';
import { containsOneItemMethod, containsStrictMethod, doesntContainMethod } from './containsOneItem.ts';
import { countByMethod, countMethod } from './count.ts';
import { crossJoinMethod, multiplyMethod } from './crossJoin.ts';
import {
	diffAssocMethod,
	diffAssocUsingMethod,
	diffKeysMethod,
	diffKeysUsingMethod,
	diffMethod,
	diffUsingMethod,
} from './diff.ts';
import { dotMethod, undotMethod } from './dot.ts';
import { ddMethod, dumpMethod } from './dump.ts';
import { doesntContainStrictMethod, duplicatesMethod } from './duplicates.ts';
import { duplicatesStrictMethod } from './duplicatesStrict.ts';
import { eachMethod } from './each.ts';
import { eachSpreadMethod } from './eachSpread.ts';
import { ensureMethod } from './ensure.ts';
import { everyMethod } from './every.ts';
import { exceptMethod } from './except.ts';
import { filterMethod } from './filter.ts';
import { firstMethod } from './first.ts';
import { firstOrFailMethod, firstWhereMethod, soleMethod } from './firstWhere.ts';
import { flatMapMethod } from './flatMap.ts';
import { flattenMethod } from './flatten.ts';
import { flipMethod } from './flip.ts';
import { getMethod } from './get.ts';
import { getOrPutMethod, selectMethod } from './getOrPut.ts';
import { groupByMethod } from './groupBy.ts';
import { hasAnyMethod, hasMethod } from './has.ts';
import { hasManyMethod, hasSoleMethod } from './hasSole.ts';
import {
	intersectAssocMethod,
	intersectAssocUsingMethod,
	intersectByKeysMethod,
	intersectMethod,
	intersectUsingMethod,
} from './intersect.ts';
import { isEmptyMethod, isNotEmptyMethod } from './isEmpty.ts';
import { implodeMethod, joinMethod } from './join.ts';
import { keyByMethod } from './keyBy.ts';
import { keysMethod } from './keys.ts';
import { lastMethod } from './last.ts';
import { lazyFirstMethod, lazyMethod } from './lazy.ts';
import { mapMethod } from './map.ts';
import { mapIntoMethod, mapSpreadMethod, mapWithKeysMethod } from './mapInto.ts';
import { mapToDictionaryMethod, mapToGroupsMethod, mapWithKeyMethod } from './mapVariants.ts';
import { maxMethod } from './max.ts';
import { medianMethod, modeMethod } from './median.ts';
import { mergeMethod } from './merge.ts';
import { mergeRecursiveMethod } from './mergeRecursive.ts';
import { minMethod } from './min.ts';
import { offsetExistsMethod, offsetGetMethod, offsetSetMethod, offsetUnsetMethod } from './offset.ts';
import { onlyMethod } from './only.ts';
import { padMethod, spliceMethod } from './pad.ts';
import { partitionMethod } from './partition.ts';
import { percentageMethod } from './percentage.ts';
import { pipeIntoMethod, pipeMethod, pipeThroughMethod } from './pipe.ts';
import { pluckMethod } from './pluck.ts';
import { popMethod, shiftMethod } from './pop.ts';
import { forgetMethod, pullMethod } from './pull.ts';
import { prependMethod, pushMethod, putMethod } from './put.ts';
import { nthMethod, randomMethod } from './random.ts';
import { reduceMethod } from './reduce.ts';
import { reduceIntoMethod, reduceSpreadMethod, reduceWithKeysMethod } from './reduceVariants.ts';
import { rejectMethod } from './reject.ts';
// Phase 3 imports
import { replaceMethod, replaceRecursiveMethod } from './replace.ts';
import { reverseMethod } from './reverse.ts';
import { searchMethod, valueMethod } from './search.ts';
import { shuffleMethod } from './shuffle.ts';
import { skipMethod } from './skip.ts';
import { skipUntilMethod, skipWhileMethod, takeUntilMethod, takeWhileMethod } from './skipTake.ts';
import { sliceMethod } from './slice.ts';
import { forPageMethod, slidingMethod } from './sliding.ts';
import { someMethod } from './some.ts';
import { sortDescMethod, sortKeysDescMethod, sortKeysMethod, sortKeysUsingMethod, sortMethod } from './sort.ts';
import { sortByDescMethod, sortByMethod } from './sortBy.ts';
import { splitInMethod, splitMethod } from './split.ts';
import { sumMethod } from './sum.ts';
import { takeMethod } from './take.ts';
import { tapMethod } from './tap.ts';
import { toJsonMethod, toPrettyJsonMethod, toStringMethod } from './toJson.ts';
import { transformMethod } from './transform.ts';
import { uniqueMethod } from './unique.ts';
import { uniqueStrictMethod } from './uniqueStrict.ts';
import { valuesMethod } from './values.ts';
import {
	unlessEmptyMethod,
	unlessMethod,
	unlessNotEmptyMethod,
	whenEmptyMethod,
	whenMethod,
	whenNotEmptyMethod,
} from './when.ts';
import { whereMethod, whereStrictMethod } from './where.ts';
import { whereBetweenMethod } from './whereBetween.ts';
import { whereInMethod, whereNotInMethod } from './whereIn.ts';
import { whereInStrictMethod, whereInstanceOfMethod, whereNotInStrictMethod } from './whereInstance.ts';
import { whereNotBetweenMethod } from './whereNotBetween.ts';
import { whereNotNullMethod, whereNullMethod } from './whereNull.ts';
import { withMethod } from './with.ts';

export const allMethods: readonly MethodDefinition[] = [
	// Original methods
	avgMethod,
	averageMethod,
	chunkMethod,
	collapseMethod,
	concatMethod,
	containsMethod,
	countMethod,
	countByMethod,
	eachMethod,
	everyMethod,
	exceptMethod,
	filterMethod,
	firstMethod,
	flatMapMethod,
	flattenMethod,
	flipMethod,
	groupByMethod,
	implodeMethod,
	joinMethod,
	keyByMethod,
	keysMethod,
	lastMethod,
	mapMethod,
	maxMethod,
	mergeMethod,
	minMethod,
	onlyMethod,
	partitionMethod,
	pluckMethod,
	reduceMethod,
	rejectMethod,
	reverseMethod,
	shuffleMethod,
	skipMethod,
	sliceMethod,
	someMethod,
	sortByMethod,
	sortByDescMethod,
	sumMethod,
	takeMethod,
	tapMethod,
	uniqueMethod,
	valuesMethod,
	whereMethod,
	whereStrictMethod,
	whereInMethod,
	whereNotInMethod,
	// New methods
	allMethod,
	toArrayMethod,
	collectMethod,
	toBaseMethod,
	combineMethod,
	unionMethod,
	zipMethod,
	containsOneItemMethod,
	containsStrictMethod,
	doesntContainMethod,
	diffMethod,
	diffKeysMethod,
	diffAssocMethod,
	dotMethod,
	undotMethod,
	dumpMethod,
	ddMethod,
	duplicatesStrictMethod,
	eachSpreadMethod,
	ensureMethod,
	firstWhereMethod,
	firstOrFailMethod,
	soleMethod,
	getMethod,
	hasMethod,
	hasAnyMethod,
	intersectMethod,
	intersectByKeysMethod,
	isEmptyMethod,
	isNotEmptyMethod,
	lazyMethod,
	mapIntoMethod,
	mapSpreadMethod,
	mapWithKeysMethod,
	medianMethod,
	modeMethod,
	offsetExistsMethod,
	offsetGetMethod,
	offsetSetMethod,
	offsetUnsetMethod,
	padMethod,
	spliceMethod,
	pipeMethod,
	pipeIntoMethod,
	pipeThroughMethod,
	popMethod,
	shiftMethod,
	pullMethod,
	forgetMethod,
	putMethod,
	pushMethod,
	prependMethod,
	randomMethod,
	nthMethod,
	searchMethod,
	valueMethod,
	sortMethod,
	sortDescMethod,
	sortKeysMethod,
	sortKeysDescMethod,
	toJsonMethod,
	toPrettyJsonMethod,
	toStringMethod,
	transformMethod,
	whenMethod,
	unlessMethod,
	whenEmptyMethod,
	whenNotEmptyMethod,
	unlessEmptyMethod,
	unlessNotEmptyMethod,
	whereBetweenMethod,
	whereNotBetweenMethod,
	whereNullMethod,
	whereNotNullMethod,
	// Phase 2 methods
	addMethod,
	unshiftMethod,
	afterMethod,
	beforeMethod,
	skipUntilMethod,
	skipWhileMethod,
	takeUntilMethod,
	takeWhileMethod,
	slidingMethod,
	forPageMethod,
	crossJoinMethod,
	multiplyMethod,
	chunkWhileMethod,
	collapseWithKeysMethod,
	splitMethod,
	splitInMethod,
	uniqueStrictMethod,
	duplicatesMethod,
	doesntContainStrictMethod,
	percentageMethod,
	getOrPutMethod,
	selectMethod,
	whereInstanceOfMethod,
	whereInStrictMethod,
	whereNotInStrictMethod,
	hasManyMethod,
	hasSoleMethod,
	mapToDictionaryMethod,
	mapToGroupsMethod,
	mapWithKeyMethod,
	reduceIntoMethod,
	reduceSpreadMethod,
	reduceWithKeysMethod,
	// Phase 3 methods
	diffUsingMethod,
	diffKeysUsingMethod,
	diffAssocUsingMethod,
	intersectUsingMethod,
	intersectAssocMethod,
	intersectAssocUsingMethod,
	sortKeysUsingMethod,
	lazyFirstMethod,
	replaceMethod,
	replaceRecursiveMethod,
	mergeRecursiveMethod,
	withMethod,
] as const;
