import type { Parser } from '../core/parser';

import { context } from '../core/context';
import { failure } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Succeed with `null` when a parser does not match, consuming nothing. Use it
 * to rule something out, such as a keyword where a name is expected.
 *
 * @example
 * not(string('hello'))('world') // { ok: true, value: null, index: 0 }
 */
export const not = <T>(parser: Parser<T>) => {
    return create<null>((input, index = 0, ctx) => {
        const result = parser(input, index, context());

        return result.ok ? failure(ctx, index) : success(null, index);
    });
};
