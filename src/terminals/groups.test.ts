import { describe, expect, expectTypeOf, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { type Parser } from '../core/parser';
import { groups, namedGroups } from './groups';

describe('groups', () => {
    it('should return the capture groups and move past the whole match', () => {
        assertSuccess(
            groups(/(\d{4})-(\d{2})-(\d{2})/)('2026-10-02T'),
            ['2026', '10', '02'],
            10,
        );
    });

    it('should turn groups that took no part into null', () => {
        assertSuccess(groups(/(\d+)([dw])?/)('3x'), ['3', null], 1);
    });

    it('should return an empty array for a pattern without groups', () => {
        assertSuccess(groups(/\d+/)('12'), [], 2);
    });

    it('should match at the offset only, never further on', () => {
        assertSuccess(groups(/(\d+)/)('ab12', 2), ['12'], 4);
        assertFailure(groups(/(\d+)/)('ab12'), 0, ['/(\\d+)/']);
    });

    it('should strip a leading caret like regex', () => {
        assertSuccess(groups(/^(\d+)/)('ab12', 2), ['12'], 4);
    });

    it('should use the given expectation', () => {
        assertFailure(groups(/(\d+)/, 'number')('x'), 0, ['number']);
    });

    it('should reject the global flag', () => {
        expect(() => groups(/(a)/g)).toThrow('Global flag');
    });

    it('should be typed as nullable strings', () => {
        expectTypeOf(groups(/(a)/)).toEqualTypeOf<Parser<(string | null)[]>>();
    });
});

describe('namedGroups', () => {
    it('should return the named groups', () => {
        assertSuccess(
            namedGroups(/(?<count>\d+)(?<unit>[dw])/)('3d'),
            { count: '3', unit: 'd' },
            2,
        );
    });

    it('should turn named groups that took no part into null', () => {
        assertSuccess(
            namedGroups(/(?<count>\d+)(?<unit>[dw])?/)('3'),
            { count: '3', unit: null },
            1,
        );
    });

    it('should return an empty object for a pattern without named groups', () => {
        assertSuccess(namedGroups(/(\d+)/)('3'), {}, 1);
    });

    it('should fail like regex', () => {
        assertFailure(namedGroups(/(?<n>\d+)/)('x'), 0, ['/(?<n>\\d+)/']);
    });

    it('should be typed as a record of nullable strings', () => {
        expectTypeOf(namedGroups(/(?<a>a)/)).toEqualTypeOf<
            Parser<Record<string, string | null>>
        >();
    });
});
