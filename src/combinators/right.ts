import type { Parser } from '../core/parser';

import { create } from '../core/parser';

/**
 * Parse two parsers in sequence and keep the right result.
 *
 * @example
 * right(string('hello'), string('world'))('helloworld') // { ok: true, value: 'world', index: 10 }
 */
export const right = <A, B>(parserA: Parser<A>, parserB: Parser<B>) => {
    return create<B>((input, index = 0, ctx) => {
        const a = parserA(input, index, ctx);
        if (!a.ok) {
            return a;
        }

        return parserB(input, a.index, ctx);
    });
};
