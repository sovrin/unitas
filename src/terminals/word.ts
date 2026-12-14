import { lexeme } from '../combinators/lexeme';
import { map } from '../combinators/map';
import { sequence } from '../combinators/sequence';
import { create } from '../core/parser';
import { regex } from './regex';
import { string } from './string';

/**
 * Parse a keyword and the whitespace after it, failing if a word character
 * follows. So `let` matches in `let x` but not in `let1`.
 *
 * @example
 * word('let')('let x') // { ok: true, value: 'let', index: 4 }
 * word('let')('let1') // { ok: false, index: 3, expected: ['end of word'] }
 * word('if')('if (x)') // { ok: true, value: 'if', index: 3 }
 */
// Named so a failure reads "expected end of word", not the lookahead's regex source.
const boundary = regex(/(?!\w)/, 'end of word');

export const word = (targetWord: string) => {
    return create<string>(
        lexeme(map(sequence(string(targetWord), boundary), ([w]) => w)),
    );
};
