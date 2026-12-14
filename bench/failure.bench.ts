import { throws } from 'node:assert/strict';
import { bench, describe } from 'vitest';

import { ParseError, parse, run } from '../src';
import { generate, json } from './json';

const input = generate(10_000);
const cut = input.indexOf(':', input.length * 0.9) + 1;
const broken = `${input.slice(0, cut)} @${input.slice(cut)}`;
throws(() => run(json, broken), ParseError);

describe('json ~10 kB, valid: cost of error tracking', () => {
    bench('run (tracks ctx)', () => {
        run(json, input);
    });
    bench('bare call (no ctx)', () => {
        json(input);
    });
});

describe('json ~10 kB, error at ~90%', () => {
    bench('run (throws ParseError)', () => {
        try {
            run(json, broken);
        } catch {
            // expected
        }
    });
    bench('parse (returns failure)', () => {
        parse(json, broken);
    });
    // No ctx and no end-of-input check: the floor for the failing path.
    bench('bare call (no ctx)', () => {
        json(broken);
    });
});
