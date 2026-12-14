import { choice } from '../combinators/choice';
import { map } from '../combinators/map';
import { create } from '../core/parser';
import { crlf } from './crlf';
import { eof } from './eof';
import { nl } from './nl';

const parser = choice(
    nl,
    crlf,
    map(eof, () => ''),
);

/**
 * Parse a line ending: `\n`, `\r\n` or the end of input.
 *
 * @example
 * eol('\nabc') // { ok: true, value: '\n', index: 1 }
 * eol('') // { ok: true, value: '', index: 0 }
 */
export const eol = create<string>(parser);
