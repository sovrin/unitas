import { describe, expectTypeOf, it } from 'vitest';

import { digits } from '../../test/helpers';
import { assertFailure, assertSuccess } from '../../test/utils';
import { type Parser } from '../core/parser';
import { refine } from './refine';

const words: Record<string, number> = { one: 1, two: 2 };
const word = refine(digits, (n) => (n > 0 ? n : undefined));

describe('refine', () => {
    it('should keep the mapped value and the parser offset', () => {
        assertSuccess<number>(word('12x'), 12, 2);
    });

    it('should fail at the starting offset when the value maps to nothing', () => {
        assertFailure<number>(word('0', 0), 0, ['valid value']);
        assertFailure<number>(word('x 0', 2), 2, ['valid value']);
    });

    it('should use the given expectation', () => {
        const lookup = refine(digits, (n) => words[String(n)], 'number word');

        assertFailure<number>(lookup('3'), 0, ['number word']);
    });

    it('should accept null as a value', () => {
        assertSuccess<null>(refine(digits, () => null)('1'), null, 1);
    });

    it('should pass the parser failure through unchanged', () => {
        assertFailure<number>(word('x'), 0, ['digit']);
    });

    it('should drop undefined from the value type', () => {
        expectTypeOf(word).toEqualTypeOf<Parser<number>>();
    });
});
