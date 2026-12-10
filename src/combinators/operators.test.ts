import { describe, it } from 'vitest';

import { digits } from '../../test/helpers';
import { assertFailure, assertSuccess } from '../../test/utils';
import { failure } from '../core/failure';
import { lazy } from '../core/lazy';
import { create, type Parser } from '../core/parser';
import { success } from '../core/success';
import { operators } from './operators';

/** One precedence level: whichever symbol matches maps to its function. */
const symbols = <F>(table: Record<string, F>) =>
    create<F>((input, index = 0, ctx) => {
        const symbol = Object.keys(table).find((s) =>
            input.startsWith(s, index),
        );

        return symbol
            ? success(table[symbol], index + symbol.length)
            : failure(ctx, index, ...Object.keys(table));
    });

const arithmetic = (term: Parser<number>) =>
    operators(term, [
        { prefix: symbols({ '-': (n: number) => -n }) },
        { postfix: symbols({ '!': (n: number) => n * 10 }) },
        { right: symbols({ '^': (l: number, r: number) => l ** r }) },
        {
            left: symbols({
                '*': (l: number, r: number) => l * r,
                '/': (l: number, r: number) => l / r,
            }),
        },
        {
            left: symbols({
                '+': (l: number, r: number) => l + r,
                '-': (l: number, r: number) => l - r,
            }),
        },
    ]);

describe('operators', () => {
    const expr = arithmetic(digits);

    it('should parse a lone term', () => {
        assertSuccess<number>(expr('7'), 7, 1);
    });

    it('should bind tighter levels first', () => {
        assertSuccess<number>(expr('1+2*3'), 7, 5);
        assertSuccess<number>(expr('2*3+1'), 7, 5);
    });

    it('should keep left levels left-associative', () => {
        assertSuccess<number>(expr('10-3-2'), 5, 6);
        assertSuccess<number>(expr('8/2/2'), 2, 5);
    });

    it('should keep right levels right-associative', () => {
        assertSuccess<number>(expr('2^3^2'), 512, 5);
    });

    it('should apply prefix and postfix levels', () => {
        assertSuccess<number>(expr('-2+3'), 1, 4);
        assertSuccess<number>(expr('2!+1'), 21, 4);
    });

    it('should recurse into parentheses through lazy', () => {
        const nested: Parser<number> = lazy(() =>
            arithmetic(
                create<number>((input, index = 0, ctx) => {
                    if (input[index] !== '(') return digits(input, index, ctx);

                    const inner = nested(input, index + 1, ctx);
                    if (!inner.ok || input[inner.index] !== ')') {
                        return failure(ctx, inner.index, "')'");
                    }

                    return success(inner.value, inner.index + 1);
                }),
            ),
        );

        assertSuccess<number>(nested('(1+2)*3'), 9, 7);
    });

    it('should return the term itself for an empty table', () => {
        assertSuccess<number>(operators(digits, [])('42'), 42, 2);
    });

    it('should fail when there is no term', () => {
        assertFailure<number>(expr('+'));
    });

    it('should stop before a dangling operator', () => {
        assertSuccess<number>(expr('1+'), 1, 1);
    });

    it('should leave the reported failure to the term', () => {
        assertFailure<number>(
            operators(digits, [
                { left: symbols({ '+': (l: number, r: number) => l + r }) },
            ])(''),
            0,
            ['digit'],
        );
    });
});
