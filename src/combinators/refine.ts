import type { Parser } from '../core/parser';

import { failure } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Map a parsed value through a function, failing where it returns `undefined`.
 * The keyword lookup: read a word, look it up, fail if it names nothing.
 *
 * The failure is reported at the starting offset, as with {@link validate}.
 * Only `undefined` means no value; `null` is a legitimate result.
 *
 * @example
 * const numbers = { one: 1, two: 2 };
 * refine(regex(/\w+/), (w) => numbers[w], 'number word')('two!') // { ok: true, value: 2, index: 3 }
 * refine(regex(/\w+/), (w) => numbers[w], 'number word')('six') // { ok: false, index: 0, expected: ['number word'] }
 * refine(digits, (n) => (n > 0 ? n : undefined))('0') // { ok: false, index: 0, expected: ['valid value'] }
 */
export const refine = <A, B>(
    parser: Parser<A>,
    transform: (value: A) => B | undefined,
    expected = 'valid value',
) => {
    return create<B>((input, index = 0, ctx) => {
        const result = parser(input, index, ctx);
        if (!result.ok) return result;

        const value = transform(result.value);

        return value === undefined
            ? failure(ctx, index, expected)
            : success(value, result.index);
    });
};
