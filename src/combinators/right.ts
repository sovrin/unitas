import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { map } from './map';
import { sequence } from './sequence';

/**
 * Parse two parsers in sequence and keep the right result.
 *
 * @example
 * right(string('hello'), string('world'))('helloworld') // { ok: true, value: 'world', index: 10 }
 */
export const right = <A, B>(parserA: Parser<A>, parserB: Parser<B>) => {
    return create<B>(map(sequence(parserA, parserB), ([, b]) => b));
};
