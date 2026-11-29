import { collect } from '../src/index.js';
import { createBehavioralTests } from './shared/collection-behavior.js';

createBehavioralTests(
	'Collection',
	(items) => collect(items),
	(c) => (c as ReturnType<typeof collect>).toArray(),
);
