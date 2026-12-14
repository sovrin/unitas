import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * A parsed value together with the offsets it was read from: `start` is where
 * it began, `end` is just past its last character.
 */
export type Spanned<T> = { value: T; start: number; end: number };

/**
 * Keep where a parsed value came from, as `start` and `end` offsets. Pass
 * `start` to `locate`, `format` or `ParseError` to point at it later, such as
 * an undeclared name found after parsing.
 *
 * @example
 * spanned(digits)('42') // { ok: true, value: { value: 42, start: 0, end: 2 }, index: 2 }
 * spanned(digits)('x = 42', 4) // { ok: true, value: { value: 42, start: 4, end: 6 }, index: 6 }
 */
export const spanned = <T>(parser: Parser<T>) => {
    return create<Spanned<T>>((input, index = 0, ctx) => {
        const result = parser(input, index, ctx);
        if (!result.ok) {
            return result;
        }

        return success(
            { value: result.value, start: index, end: result.index },
            result.index,
        );
    });
};
