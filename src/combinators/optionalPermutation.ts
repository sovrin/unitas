import type { Parser } from '../core/parser';

import { optional } from './optional';
import { permutation } from './permutation';

/**
 * Parse the given parsers in any order, each at most once, and never fail.
 * Members that did not match are `null`. Pass the parsers as arguments for a
 * tuple, or as one object for a result typed by key.
 *
 * The same as {@link permutation} with every member wrapped in `optional`:
 * parsing stops at the first point where none of the remaining members
 * consumes anything, a zero-width match does not use up a turn, and when two
 * members could match the same text, the one listed first wins.
 *
 * @example
 * optionalPermutation(char('a'), char('b'), char('c'))('cab') // { ok: true, value: ['a', 'b', 'c'], index: 3 }
 * optionalPermutation(char('a'), char('b'), char('c'))('ca!') // { ok: true, value: ['a', null, 'c'], index: 2 }
 * optionalPermutation(char('a'), char('b'))('aa') // { ok: true, value: ['a', null], index: 1 }
 * optionalPermutation(optional(char('a')), char('b'))('b') // { ok: true, value: [null, 'b'], index: 1 }
 * optionalPermutation({ a: char('a'), b: char('b') })('ba') // { ok: true, value: { a: 'a', b: 'b' }, index: 2 }
 */
export function optionalPermutation<T extends readonly unknown[]>(
    ...parsers: { [K in keyof T]: Parser<T[K]> }
): Parser<{ [K in keyof T]: T[K] | null }>;
export function optionalPermutation<
    T extends Record<string, unknown>,
>(parsers: {
    [K in keyof T]: Parser<T[K]>;
}): Parser<{ [K in keyof T]: T[K] | null }>;
export function optionalPermutation(
    ...args: Parser[] | [Record<string, Parser>]
): Parser<unknown> {
    // One argument that is not a parser is the object form.
    if (args.length === 1 && typeof args[0] !== 'function') {
        return permutation(
            Object.fromEntries(
                Object.entries(args[0]).map(([key, parser]) => [
                    key,
                    optional(parser),
                ]),
            ),
        );
    }

    return permutation(...(args as Parser[]).map((parser) => optional(parser)));
}
