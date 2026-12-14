import { ok } from 'node:assert/strict';
import { bench, describe } from 'vitest';

import type { Parser } from '../src';

import { choice, many, sequence } from '../src/combinators';
import { digit, digits, letters, whitespaces } from '../src/primitives';
import { char, charOf, regex, string } from '../src/terminals';

// Every case must consume its whole input, or it measures an early failure.
const consumes = (input: string, ...parsers: Parser[]) => {
    for (const parser of parsers) {
        const result = parser(input);
        ok(result.ok && result.index === input.length);
    }
};

describe('10k digits: combinators vs one regex', () => {
    const input = '1234567890'.repeat(1_000);
    const digitByDigit = many(digit);
    const pattern = regex(/\d+/);
    consumes(input, digitByDigit, pattern);

    bench('many(digit)', () => {
        digitByDigit(input);
    });
    bench('regex(/\\d+/)', () => {
        pattern(input);
    });
});

describe('3333 x "abc": sequence vs hand-written', () => {
    const input = 'abc'.repeat(3_333);
    const abc = many(sequence(char('a'), char('b'), char('c')));
    consumes(input, abc);

    bench('many(sequence(a, b, c))', () => {
        abc(input);
    });
    bench('hand-written loop', () => {
        const out: string[][] = [];
        let at = 0;

        while (input.startsWith('abc', at)) {
            out.push(['a', 'b', 'c']);
            at += 3;
        }
    });
});

describe('10k chars: choice where the 5th alternative matches', () => {
    const input = 'e'.repeat(10_000);
    const alternatives = many(
        choice(char('a'), char('b'), char('c'), char('d'), char('e')),
    );
    const set = many(charOf(['a', 'b', 'c', 'd', 'e'] as const));
    consumes(input, alternatives, set);

    bench('many(choice(a..e))', () => {
        alternatives(input);
    });
    bench('many(charOf([a..e]))', () => {
        set(input);
    });
});

describe('10k chars: single-character terminals', () => {
    const input = 'x'.repeat(10_000);
    const viaChar = many(char('x'));
    const viaString = many(string('x'));
    const viaCharOf = many(charOf(['x'] as const));
    consumes(input, viaChar, viaString, viaCharOf);

    bench("many(char('x'))", () => {
        viaChar(input);
    });
    bench("many(string('x'))", () => {
        viaString(input);
    });
    bench("many(charOf(['x']))", () => {
        viaCharOf(input);
    });
});

describe('10k chars: run-of-characters primitives', () => {
    const numeric = '1234567890'.repeat(1_000);
    const alphabetic = 'abcdefghij'.repeat(1_000);
    const blank = ' \t\n  '.repeat(2_000);
    consumes(numeric, digits);
    consumes(alphabetic, letters);
    consumes(blank, whitespaces);

    bench('digits', () => {
        digits(numeric);
    });
    bench('letters', () => {
        letters(alphabetic);
    });
    bench('whitespaces', () => {
        whitespaces(blank);
    });
});
