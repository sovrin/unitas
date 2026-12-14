import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { regex } from '../terminals/regex';
import { left } from './left';

const trailing = regex(/\s*/);

/**
 * Run a parser and skip the whitespace after it.
 *
 * @example
 * lexeme(string('hello'))('hello   world') // { ok: true, value: 'hello', index: 8 }
 */
export const lexeme = <T>(parser: Parser<T>) => {
    return create<T>(left(parser, trailing));
};
