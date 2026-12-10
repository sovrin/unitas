import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { chainLeft1 } from './chainLeft1';
import { chainRight1 } from './chainRight1';
import { postfix } from './postfix';
import { prefix } from './prefix';

/**
 * One row of an {@link operators} table. Several operators of the same
 * precedence go into one row through `choice`.
 */
export type OperatorLevel<T> =
    | { prefix: Parser<(value: T) => T> }
    | { postfix: Parser<(value: T) => T> }
    | { left: Parser<(left: T, right: T) => T> }
    | { right: Parser<(left: T, right: T) => T> };

/**
 * Build an expression parser from a precedence table, tightest-binding level
 * first.
 *
 * Each level wraps the one before it: `prefix`/`postfix` with
 * {@link prefix}/{@link postfix}, `left`/`right` with
 * {@link chainLeft1}/{@link chainRight1}. For parentheses, make `term` a
 * `choice` that refers back to the whole expression through `grammar` or
 * `lazy`.
 *
 * @example
 * const neg = map(char('-'), () => (n) => -n);
 * const mul = map(char('*'), () => (l, r) => l * r);
 * const add = map(char('+'), () => (l, r) => l + r);
 * operators(digits, [{ prefix: neg }, { left: mul }, { left: add }])('-1+2*3') // { ok: true, value: 5, index: 6 }
 */
export const operators = <T>(
    term: Parser<T>,
    table: readonly OperatorLevel<T>[],
) => {
    return create<T>(
        table.reduce<Parser<T>>((tighter, level) => {
            if ('prefix' in level) return prefix(level.prefix, tighter);
            if ('postfix' in level) return postfix(tighter, level.postfix);
            if ('left' in level) return chainLeft1(tighter, level.left);

            return chainRight1(tighter, level.right);
        }, term),
    );
};
