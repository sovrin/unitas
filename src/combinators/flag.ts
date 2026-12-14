import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Try a parser and return whether it matched, as `true` or `false`. Never
 * fails, and consumes nothing when it does not match.
 *
 * @example
 * flag(string('*'))('*abc') // { ok: true, value: true, index: 1 }
 * flag(string('*'))('abc') // { ok: true, value: false, index: 0 }
 */
export const flag = <T>(parser: Parser<T>): Parser<boolean> => {
    return create<boolean>((input, index = 0, ctx) => {
        const result = parser(input, index, ctx);

        return result.ok ? success(true, result.index) : success(false, index);
    });
};
