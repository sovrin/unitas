import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { many } from './many';
import { map } from './map';

/**
 * Skip zero or more occurrences of a parser and return `null`. Never fails.
 *
 * @example
 * skipMany(char('a'))('aaabc') // { ok: true, value: null, index: 3 }
 */
export const skipMany = <T>(parser: Parser<T>) => {
    return create<null>(map(many(parser), () => null));
};
