import { collect } from '../src/index.ts';
import { createBehavioralTests } from './shared/collection-behavior.ts';

createBehavioralTests(
	'Collection',
	(items) => collect(items),
	(c) => (c as ReturnType<typeof collect>).toArray(),
);
