import { describe, it } from 'vitest';

import { assertSuccess, assertFailure } from '../../test/utils';
import { float } from './float';

describe('float', () => {
    it('should parse a positive float', () => {
        const result = float('1.23');

        assertSuccess<number>(result, 1.23, 4);
    });

    it('should parse a negative float', () => {
        const result = float('-2.5');

        assertSuccess<number>(result, -2.5, 4);
    });

    it('should parse float with many decimal places', () => {
        const result = float('123.456789');

        assertSuccess<number>(result, 123.456789, 10);
    });

    it('should fail on integer input', () => {
        const result = float('123');

        assertFailure<number>(result, 0, ['float']);
    });

    it('should fail on non-numeric input', () => {
        const result = float('abc');

        assertFailure<number>(result, 0, ['float']);
    });

    it('should fail on decimal without leading digit', () => {
        const result = float('.5');

        assertFailure<number>(result, 0, ['float']);
    });

    it('should stop at non-numeric character', () => {
        const result = float('1.23abc');

        assertSuccess<number>(result, 1.23, 4);
    });
});
