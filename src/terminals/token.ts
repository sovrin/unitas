import { lexeme } from '../combinators/lexeme';
import { create } from '../core/parser';
import { string } from './string';

/**
 * Parse a string and the whitespace after it, whatever follows. Unlike `word`,
 * it also matches `let` at the start of `let1`.
 *
 * @example
 * token('let')('let x') // { ok: true, value: 'let', index: 4 }
 * token('let')('let1') // { ok: true, value: 'let', index: 3 }
 * token('let')('let  x') // { ok: true, value: 'let', index: 5 }
 */
export const token = <T extends string>(input: T) => {
    return create<T>(lexeme(string(input)));
};
