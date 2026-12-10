import { describe, expect, expectTypeOf, it } from 'vitest';

import { digits, nothing } from '../../test/helpers';
import { assertSuccess, createTestParser } from '../../test/utils';
import { create, type Parser } from '../core/parser';
import { success } from '../core/success';
import { optionalPermutation } from './optionalPermutation';

const a = createTestParser('a');
const b = createTestParser('b');
const c = createTestParser('c');

describe('optionalPermutation', () => {
    it('should accept every member in any order, returning listed order', () => {
        for (const input of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) {
            assertSuccess(
                optionalPermutation(a, b, c)(input),
                ['a', 'b', 'c'],
                3,
            );
        }
    });

    it('should leave members that never matched as null', () => {
        assertSuccess(optionalPermutation(a, b, c)('ca!'), ['a', null, 'c'], 2);
    });

    it('should end at a repeat instead of failing', () => {
        assertSuccess(optionalPermutation(a, b)('aa'), ['a', null], 1);
    });

    it('should succeed on empty input', () => {
        assertSuccess(optionalPermutation(a, b)(''), [null, null], 0);
    });

    it('should not let a zero-width match use up a turn', () => {
        assertSuccess(optionalPermutation(nothing, b)('b'), [null, 'b'], 1);
    });

    it('should keep the value of a zero-width match, as a default', () => {
        const unit = create<string>((_input, index = 0) => success('d', index));

        assertSuccess(optionalPermutation(digits, unit)('3'), [3, 'd'], 1);
    });

    it('should let the first listed member win when two could match', () => {
        const either = createTestParser('a');

        assertSuccess(optionalPermutation(a, either)('a'), ['a', null], 1);
    });

    it('should succeed with no members', () => {
        assertSuccess(optionalPermutation()('x'), [], 0);
        assertSuccess(optionalPermutation({})('x', 0), {}, 0);
    });

    it('should parse at an offset', () => {
        assertSuccess(optionalPermutation(a, b)('xba', 1), ['a', 'b'], 3);
    });

    describe('object form', () => {
        it('should return values by key', () => {
            assertSuccess(
                optionalPermutation({ a, b })('ba'),
                { a: 'a', b: 'b' },
                2,
            );
        });

        it('should keep keys of members that did not match', () => {
            assertSuccess(
                optionalPermutation({ count: digits, unit: b })('12'),
                { count: 12, unit: null },
                2,
            );
        });

        it('should type each key as its value or null', () => {
            const parser = optionalPermutation({ count: digits, unit: b });

            expectTypeOf(parser).toEqualTypeOf<
                Parser<{ count: number | null; unit: 'b' | null }>
            >();
        });
    });

    it('should type each tuple position as its value or null', () => {
        expectTypeOf(optionalPermutation(digits, b)).toEqualTypeOf<
            Parser<[number | null, 'b' | null]>
        >();
    });

    it('should never fail', () => {
        expect(optionalPermutation(a)('zzz').ok).toBe(true);
    });
});
