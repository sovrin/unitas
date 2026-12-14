import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { many1 } from './many1';
import { map } from './map';

/**
 * Skip one or more occurrences of a parser and return `null`.
 *
 * @example
 * skipMany1(char('a'))('aaabc') // { ok: true, value: null, index: 3 }
 */
export const skipMany1 = <T>(parser: Parser<T>) => {
    return create<null>(map(many1(parser), () => null));
};
