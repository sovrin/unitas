import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { eof } from '../primitives/eof';
import { whitespaces } from '../primitives/whitespaces';
import { choice } from './choice';
import { left } from './left';

const end = choice(whitespaces, eof);

/**
 * A parser that must be followed by whitespace or the end of input. The
 * whitespace is consumed and the parser value kept.
 *
 * Unlike {@link lexeme} and {@link token}, the whitespace is required, so
 * `/todo` does not match inside `/todo/x`. Unlike {@link word}, it takes any
 * parser and ends at whitespace, not at the next non-word character.
 *
 * @example
 * term(regex(/\w+/))('todo call') // { ok: true, value: 'todo', index: 5 }
 * term(regex(/\w+/))('todo') // { ok: true, value: 'todo', index: 4 }
 * term(regex(/\w+/))('todo/x') // { ok: false, index: 4, expected: ['whitespace', 'end of input'] }
 * term(regex(/\S+/))('>fri send') // { ok: true, value: '>fri', index: 5 }
 */
export const term = <T>(parser: Parser<T>) => {
    return create<T>(left(parser, end));
};
