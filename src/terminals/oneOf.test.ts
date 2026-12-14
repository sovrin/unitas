import { describe, expectTypeOf, it } from 'vitest';

import type { Parser } from '../core/parser';

import { assertFailure, assertSuccess } from '../../test/utils';
import { label } from '../core/label';
import { memoize } from '../core/memoize';
import { oneOf } from './oneOf';

describe('oneOf', () => {
    it('should match first string in the set', () => {
        const parser = oneOf(['foo', 'bar', 'baz'] as const);
        const result = parser('foorest');

        assertSuccess<'foo' | 'bar' | 'baz'>(result, 'foo', 3);
    });

    it('should match a later string in the set', () => {
        const parser = oneOf(['foo', 'bar', 'baz'] as const);
        const result = parser('barbarian');

        assertSuccess<'foo' | 'bar' | 'baz'>(result, 'bar', 3);
    });

    it('should fail when no string matches', () => {
        const parser = oneOf(['foo', 'bar', 'baz'] as const);
        const result = parser('qux');

        assertFailure<'foo' | 'bar' | 'baz'>(result);
    });

    it('should match and consume the full string leaving empty remainder', () => {
        const parser = oneOf(['foo', 'bar'] as const);
        const result = parser('foo');

        assertSuccess<'foo' | 'bar'>(result, 'foo', 3);
    });

    it('should fail on empty input', () => {
        const parser = oneOf(['foo', 'bar'] as const);
        const result = parser('');

        assertFailure<'foo' | 'bar'>(result);
    });

    it('should work with a single-element tuple', () => {
        const parser = oneOf(['hello'] as const);
        const result = parser('hello world');

        assertSuccess<'hello'>(result, 'hello', 5);
    });

    it('should match strings with multi-character tokens', () => {
        const parser = oneOf(['+=', '+', '='] as const);
        const result = parser('+=1');

        assertSuccess<'+=' | '+' | '='>(result, '+=', 2);
    });

    it('should match the longest candidate whatever order they are listed in', () => {
        const parser = oneOf(['+', '+='] as const);
        const result = parser('+=1');

        assertSuccess<'+' | '+='>(result, '+=', 2);
    });

    it('should still fall back to a shorter candidate', () => {
        const parser = oneOf(['+', '+='] as const);
        const result = parser('+1');

        assertSuccess<'+' | '+='>(result, '+', 1);
    });

    it('should fail when input is a prefix of a candidate but not a full match', () => {
        const parser = oneOf(['foobar'] as const);
        const result = parser('foo');

        assertFailure<'foobar'>(result);
    });

    // An inline array once widened to string inside a generic like lexeme.
    it('should keep the literal union when passed inline to a generic', () => {
        type Level = Parser<'INFO' | 'WARN' | 'ERROR'>;

        expectTypeOf(
            label(oneOf(['INFO', 'WARN', 'ERROR']), 'level'),
        ).toEqualTypeOf<Level>();
        expectTypeOf(
            memoize(oneOf(['INFO', 'WARN', 'ERROR'])),
        ).toEqualTypeOf<Level>();
    });
});
