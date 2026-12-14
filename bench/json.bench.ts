import { deepEqual } from 'node:assert/strict';
import { bench, describe } from 'vitest';

import { run } from '../src';
import { generate, json } from './json';
import { sizes } from './random';

for (const size of sizes) {
    const input = generate(size);
    deepEqual(run(json, input), JSON.parse(input));

    describe(`json ~${size} B`, () => {
        bench('unitas', () => {
            run(json, input);
        });

        // The ceiling: native, not something a combinator library can reach.
        bench('JSON.parse', () => {
            JSON.parse(input);
        });
    });
}
