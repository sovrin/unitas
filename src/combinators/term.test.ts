import { describe, it } from 'vitest';

import { digits } from '../../test/helpers';
import {
    assertFailure,
    assertSuccess,
    createTestParser,
} from '../../test/utils';
import { term } from './term';

describe('term', () => {
    it('should consume all the whitespace after the parser', () => {
        assertSuccess<number>(term(digits)('12 \n\t x'), 12, 6);
    });

    it('should accept the end of input', () => {
        assertSuccess<number>(term(digits)('12'), 12, 2);
    });

    it('should fail where neither follows, naming both', () => {
        assertFailure<number>(term(digits)('12/x'), 2, [
            'whitespace',
            'end of input',
        ]);
    });

    it('should pass the parser failure through unchanged', () => {
        assertFailure<number>(term(digits)('x'), 0, ['digit']);
    });

    it('should parse at an offset', () => {
        assertSuccess<'b'>(term(createTestParser('b'))('ab c', 1), 'b', 3);
    });
});
