import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse three parsers in sequence and keep the middle result.
 *
 * @example
 * inner(char('('), string('hi'), char(')'))('(hi)') // { ok: true, value: 'hi', index: 4 }
 */
export const inner = <A, B, C>(
    parserA: Parser<A>,
    parserB: Parser<B>,
    parserC: Parser<C>,
) => {
    return create<B>((input, index = 0, ctx) => {
        const a = parserA(input, index, ctx);
        if (!a.ok) {
            return a;
        }

        const b = parserB(input, a.index, ctx);
        if (!b.ok) {
            return b;
        }

        const c = parserC(input, b.index, ctx);
        if (!c.ok) {
            return c;
        }

        return success(b.value, c.index);
    });
};
