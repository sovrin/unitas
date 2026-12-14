import { equal } from 'node:assert/strict';
import { bench, describe } from 'vitest';

import { grammar, run } from '../src';
import {
    chainLeft1,
    choice,
    inner,
    lexeme,
    map,
    value,
} from '../src/combinators';
import { regex, token } from '../src/terminals';
import { random, sizes } from './random';

type Operator = (left: number, right: number) => number;

const add: Operator = (a, b) => a + b;
const subtract: Operator = (a, b) => a - b;
const multiply: Operator = (a, b) => a * b;
const divide: Operator = (a, b) => a / b;

const sums = [
    ['+', add],
    ['-', subtract],
] as const;
const products = [
    ['*', multiply],
    ['/', divide],
] as const;

const arithmetic = grammar<{ expr: number; term: number; factor: number }>({
    expr: (p) =>
        chainLeft1(
            p.term,
            choice(value(token('+'), add), value(token('-'), subtract)),
        ),
    term: (p) =>
        chainLeft1(
            p.factor,
            choice(value(token('*'), multiply), value(token('/'), divide)),
        ),
    factor: (p) =>
        choice(
            lexeme(map(regex(/\d+/, 'integer'), Number)),
            inner(token('('), p.expr, token(')')),
        ),
});

type Generated = { text: string; value: number };

// Builds the text and computes its value the same way, left to right.
const generate = (size: number): Generated => {
    const next = random(size);
    const count = () => 1 + Math.floor(next() * 3);

    const fold = (
        operand: () => Generated,
        operators: readonly (readonly [string, Operator])[],
        times: number,
        minLength = 0,
    ): Generated => {
        let { text, value: total } = operand();

        for (let i = 1; i < times || text.length < minLength; i++) {
            const [symbol, apply] =
                operators[Math.floor(next() * operators.length)];
            const right = operand();
            text += ` ${symbol} ${right.text}`;
            total = apply(total, right.value);
        }

        return { text, value: total };
    };

    const factor = (depth: number): Generated => {
        if (depth >= 3 || next() < 0.7) {
            const n = 1 + Math.floor(next() * 99);

            return { text: String(n), value: n };
        }

        const nested = expr(depth + 1);

        return { text: `(${nested.text})`, value: nested.value };
    };
    const term = (depth: number) =>
        fold(() => factor(depth), products, count());
    const expr = (depth: number, minLength = 0) =>
        fold(() => term(depth), sums, count(), minLength);

    return expr(0, size);
};

for (const size of sizes) {
    const { text, value: expected } = generate(size);
    equal(run(arithmetic.expr, text), expected);

    describe(`arithmetic ~${size} B`, () => {
        bench('unitas', () => {
            run(arithmetic.expr, text);
        });
    });
}
