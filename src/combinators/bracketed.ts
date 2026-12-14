import type { Parser } from '../core/parser';

import { string } from '../terminals/string';
import { surrounded } from './surrounded';

/**
 * Parse content between `[` and `]`.
 *
 * @example
 * bracketed(string('hi'))('[hi]') // { ok: true, value: 'hi', index: 4 }
 */
export const bracketed = <T>(content: Parser<T>) => {
    return surrounded(string('['), content, string(']'));
};
