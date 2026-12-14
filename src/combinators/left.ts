import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse two parsers in sequence and keep the left result.
 *
 * @example
 * left(string('hello'), string('world'))('helloworld') // { ok: true, value: 'hello', index: 10 }
 */
export const left = <A, B>(parserA: Parser<A>, parserB: Parser<B>) => {
    return create<A>((input, index = 0, ctx) => {
        const a = parserA(input, index, ctx);
        if (!a.ok) {
            return a;
        }

        const b = parserB(input, a.index, ctx);
        if (!b.ok) {
            return b;
        }

        return success(a.value, b.index);
    });
};
