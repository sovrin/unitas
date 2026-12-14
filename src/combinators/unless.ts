import type { Parser } from '../core/parser';

import { guard } from './guard';

/**
 * Run a parser only when `condition` is false; otherwise fail without consuming
 * input. The opposite of `guard`.
 *
 * @example
 * unless(false, string('hello'))('hello') // { ok: true, value: 'hello', index: 5 }
 * unless(true, string('hello'))('hello') // { ok: false, index: 0, expected: [] }
 */
export const unless = <T>(condition: boolean, parser: Parser<T>): Parser<T> =>
    guard(!condition, parser);
