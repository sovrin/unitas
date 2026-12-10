import { describe, expect, it, vi } from 'vitest';

import { digits } from '../../test/helpers';
import {
    assertFailure,
    assertSuccess,
    createTestParser,
} from '../../test/utils';
import { failure } from '../core/failure';
import { parse } from '../core/parse';
import { create } from '../core/parser';
import { success } from '../core/success';
import { trace } from './trace';

describe('trace', () => {
    it('should log a success and pass the result through', () => {
        const lines: string[] = [];
        const result = trace('num', digits, (line) => lines.push(line))('12');

        assertSuccess<number>(result, 12, 2);
        expect(lines).toEqual(['num @0 "12" → ok 12 @2']);
    });

    it('should log a failure with its expectations', () => {
        const lines: string[] = [];
        const result = trace('num', digits, (line) => lines.push(line))('x');

        assertFailure<number>(result, 0, ['digit']);
        expect(lines).toEqual(['num @0 "x" → failed @0, expected digit']);
    });

    it('should log every attempt, not just the first', () => {
        const lines: string[] = [];
        const parser = trace('a', createTestParser('a'), (line) =>
            lines.push(line),
        );

        parser('ba', 0);
        parser('ba', 1);

        expect(lines).toEqual([
            'a @0 "ba" → failed @0, expected a',
            'a @1 "a" → ok "a" @2',
        ]);
    });

    it('should keep the error message the same', () => {
        const traced = parse(
            trace('num', digits, () => {}),
            'x',
        );

        expect(traced).toEqual(parse(digits, 'x'));
    });

    it('should log a value JSON cannot show, such as a function', () => {
        const lines: string[] = [];
        const add = create((_input, index = 0) =>
            success((l: number, r: number) => l + r, index + 1),
        );

        trace('op', add, (line) => lines.push(line))('+');

        expect(lines).toEqual(['op @0 "+" → ok (l, r) => l + r @1']);
    });

    it('should log a failure without expectations', () => {
        const lines: string[] = [];
        const bare = create((_input, index = 0) => failure(undefined, index));

        trace('bare', bare, (line) => lines.push(line))('x');

        expect(lines).toEqual([
            'bare @0 "x" → failed @0, expected something else',
        ]);
    });

    it('should log to console.error by default', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        trace('num', digits)('1');

        expect(spy).toHaveBeenCalledWith('num @0 "1" → ok 1 @1');
        spy.mockRestore();
    });
});
