import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { map } from './map';

/**
 * Parse and ignore the parsed value, returning `null`.
 *
 * @example
 * consume(string('hello'))('hello world') // { ok: true, value: null, index: 5 }
 */
export const consume = <T>(parser: Parser<T>) => {
    return create<null>(map(parser, () => null));
};
