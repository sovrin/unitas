import type { Parser } from '../core/parser';

import { choice } from '../combinators/choice';
import { surrounded } from '../combinators/surrounded';
import { string } from '../terminals/string';

/**
 * Parse content between matching single or double quotes.
 *
 * @example
 * quoted(string('hello'))('"hello"') // { ok: true, value: 'hello', index: 7 }
 */
export const quoted = <T>(content: Parser<T>) => {
    return choice(
        surrounded(string('"'), content),
        surrounded(string("'"), content),
    );
};
