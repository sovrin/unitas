import type { Parser } from './parser';

import { context, record } from './context';
import { create } from './parser';

/**
 * Replace a parser's expectations with one description, such as `number`. It
 * applies only when the parser fails without consuming input: past that point,
 * the inner error is more precise.
 *
 * @example
 * label(char('x'), 'letter x')('') // { ok: false, index: 0, expected: ['letter x'] }
 */
export const label = <T>(parser: Parser<T>, expected: string): Parser<T> => {
    return create<T>((input, index = 0, ctx) => {
        const inner = context();
        const result = parser(input, index, inner);

        if (result.ok || result.index > index) {
            if (inner.furthest >= 0) {
                record(ctx, inner.furthest, inner.expected);
            }

            return result;
        }

        const described = [expected];
        record(ctx, index, described);

        return { ok: false, index, expected: described };
    });
};
