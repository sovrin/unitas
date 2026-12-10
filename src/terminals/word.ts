import { lexeme } from '../combinators/lexeme';
import { map } from '../combinators/map';
import { sequence } from '../combinators/sequence';
import { create } from '../core/parser';
import { regex } from './regex';
import { string } from './string';

/**
 * Parses a specific word and ensures it is not followed by word characters.
 * Use this when parsing keywords that should not be part of a longer identifier.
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
