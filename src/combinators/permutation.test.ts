import { describe, expect, expectTypeOf, it } from 'vitest';

import { digits, nothing } from '../../test/helpers';
import {
    assertFailure,
    assertSuccess,
    createTestParser,
} from '../../test/utils';
import { failure } from '../core/failure';
import { parse } from '../core/parse';
import { create, type Parser } from '../core/parser';
import { success } from '../core/success';
import { permutation } from './permutation';

const a = createTestParser('a');
const b = createTestParser('b');
const c = createTestParser('c');

/** `optional`, rebuilt from core: unit tests may not import other combinators. */
const maybe = <T>(parser: Parser<T>) =>
    create<T | null>((input, index = 0, ctx) => {
        const result = parser(input, index, ctx);

        return result.ok ? result : success(null, index);
    });

describe('permutation', () => {
    it('should accept the listed order', () => {
        assertSuccess<['a', 'b', 'c']>(
            permutation(a, b, c)('abc'),
            ['a', 'b', 'c'],
            3,
        );
    });

    it('should accept any order and return results in listed order', () => {
        for (const input of ['acb', 'bac', 'bca', 'cab', 'cba']) {
            assertSuccess<['a', 'b', 'c']>(
                permutation(a, b, c)(input),
                ['a', 'b', 'c'],
                3,
            );
        }
    });

    it('should keep each value typed by its position', () => {
        assertSuccess<[number, 'a']>(
            permutation(digits, a)('a12'),
            [12, 'a'],
            3,
        );
    });

    it('should match each parser only once', () => {
        assertFailure<['a', 'b']>(permutation(a, b)('aab'), 1, ['b']);
    });

    it('should fail when a parser is missing, naming what is still expected', () => {
        assertFailure<['a', 'b', 'c']>(permutation(a, b, c)('ca'), 2, ['b']);
    });

    it('should name every remaining option when none match', () => {
        assertFailure<['a', 'b']>(permutation(a, b)('x'), 0, ['a', 'b']);
    });

    it('should succeed with nothing to match', () => {
        assertSuccess<[]>(permutation()('x'), [], 0);
    });

    it('should fill in a member that matches nothing once the rest is done', () => {
        assertSuccess<[null, 'a']>(
            permutation(nothing, a)('a'),
            [null, 'a'],
            1,
        );
    });

    it('should point the error at the furthest position', () => {
        expect(parse(permutation(a, b), 'ax')).toMatchObject({
            ok: false,
            index: 1,
            expected: ['b'],
        });
    });

    it('should skip a member that fails after consuming, keeping its error', () => {
        // Reads 'a', then wants 'b': on 'ax' it fails one character in.
        const ab = create<string>((input, index = 0, ctx) =>
            input[index] === 'a'
                ? failure(ctx, index + 1, "'b'")
                : failure(ctx, index, "'a'"),
        );

        assertFailure(permutation(ab, c)('ax'), 0, ['c']);
        expect(parse(permutation(ab, c), 'ax')).toMatchObject({
            index: 1,
            expected: ["'b'"],
        });
    });

    describe('members that may match nothing', () => {
        it('should not spend their turn on a zero-width match', () => {
            assertSuccess(permutation(maybe(a), b)('ba'), ['a', 'b'], 2);
        });

        it('should be null when they never consume', () => {
            assertSuccess(permutation(maybe(a), b)('b'), [null, 'b'], 1);
            assertSuccess(permutation(maybe(a), maybe(b))(''), [null, null], 0);
        });

        it('should keep the value of a zero-width match, as a default', () => {
            const unit = create<string>((_input, index = 0) =>
                success('d', index),
            );

            assertSuccess(permutation(digits, unit)('3'), [3, 'd'], 1);
        });

        it('should still fail when a required member is missing', () => {
            assertFailure(permutation(maybe(a), b)('a'), 1, ['b']);
            assertFailure(permutation(maybe(a), b)('x'), 0, ['b']);
        });

        it('should still match each member only once', () => {
            assertFailure(permutation(maybe(a), b)('aab'), 1, ['b']);
        });
    });

    describe('object form', () => {
        it('should return values by key in any order', () => {
            assertSuccess(permutation({ a, b })('ba'), { a: 'a', b: 'b' }, 2);
        });

        it('should fail when a member is missing', () => {
            assertFailure(permutation({ a, b })('a'), 1, ['b']);
        });

        it('should succeed with no members', () => {
            assertSuccess(permutation({})('x'), {}, 0);
        });

        it('should type each key by its parser', () => {
            expectTypeOf(permutation({ n: digits, b })).toEqualTypeOf<
                Parser<{ n: number; b: 'b' }>
            >();
        });
    });

    it('should type each tuple position by its parser', () => {
        expectTypeOf(permutation(digits, b)).toEqualTypeOf<
            Parser<[number, 'b']>
        >();
    });
});
