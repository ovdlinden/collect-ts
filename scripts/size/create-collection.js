// size-limit entry: a tree-shaken collection with only the methods it uses.
import { createCollection } from '../../dist/core/index.js';
import { filter } from '../../dist/methods/filter.js';
import { first } from '../../dist/methods/first.js';
import { map } from '../../dist/methods/map.js';
import { sortBy } from '../../dist/methods/sortBy.js';

const collect = createCollection([filter, map, sortBy, first]);
console.log(
	collect([1, 2, 3])
		.filter((x) => x > 1)
		.map((x) => x * 2)
		.sortBy((x) => x)
		.first(),
);
