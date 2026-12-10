import { describe, it } from 'vitest';

import { digits, nothing } from '../../test/helpers';
import { assertFailure, assertSuccess } from '../../test/utils';
import { type Spanned, spanned } from './spanned';

describe('spanned', () => {
    it('should wrap the value with where it started and ended', () => {
        assertSuccess<Spanned<number>>(
            spanned(digits)('42'),
            { value: 42, start: 0, end: 2 },
            2,
        );
    });

    it('should count from the start of the input, not the offset', () => {
        assertSuccess<Spanned<number>>(
            spanned(digits)('x = 42;', 4),
            { value: 42, start: 4, end: 6 },
            6,
        );
    });

    it('should give an empty span to a parser that consumes nothing', () => {
        assertSuccess<Spanned<null>>(
            spanned(nothing)('abc', 1),
            { value: null, start: 1, end: 1 },
            1,
        );
    });

    it('should pass a failure through unchanged', () => {
        assertFailure<Spanned<number>>(spanned(digits)('x'), 0, ['digit']);
    });
});
