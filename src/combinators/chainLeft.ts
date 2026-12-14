import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { chainLeft1 } from './chainLeft1';
import { optional } from './optional';

/**
 * Parse zero or more terms joined by left-associative operators, so `1-2-3` is
 * `(1-2)-3`. Succeeds with `null` when there is no term.
 *
 * @example
 * chainLeft(digits, operation)('1+2+3') // { ok: true, value: 6, index: 5 }
 * chainLeft(digits, operation)('') // { ok: true, value: null, index: 0 }
 */
export const chainLeft = <T>(
    parser: Parser<T>,
    operator: Parser<(a: T, b: T) => T>,
) => {
    return create<T | null>(optional(chainLeft1(parser, operator)));
};
