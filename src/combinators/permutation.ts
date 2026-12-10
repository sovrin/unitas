import type { Parser } from '../core/parser';

import { union } from '../core/context';
import { create } from '../core/parser';
import { type Result } from '../core/result';
import { success } from '../core/success';

const NONE: readonly string[] = [];

/**
 * Parse every parser exactly once, in any order — for attributes, flags or
 * properties whose order the format leaves open. Pass the parsers as arguments
 * for a tuple in the listed order, or as one object for a result typed by key.
 *
 * At each step the first listed member that consumes input takes its turn, so
 * when two could match the same text, the earlier one wins. A member that
 * matches without consuming anything does not use up its turn: once nothing
 * else can be consumed, every member still left must match nothing, which is
 * how an `optional` member ends up `null`. Fails if any member left cannot.
 * When every member may be left out, use {@link optionalPermutation}.
 *
 * @example
 * permutation(char('a'), char('b'), char('c'))('cab') // { ok: true, value: ['a', 'b', 'c'], index: 3 }
 * permutation(optional(char('a')), char('b'))('ba') // { ok: true, value: ['a', 'b'], index: 2 }
 * permutation(optional(char('a')), char('b'))('b') // { ok: true, value: [null, 'b'], index: 1 }
 * permutation({ a: char('a'), b: char('b') })('ba') // { ok: true, value: { a: 'a', b: 'b' }, index: 2 }
 */
export function permutation<T extends readonly unknown[]>(
    ...parsers: { [K in keyof T]: Parser<T[K]> }
): Parser<T>;
export function permutation<T extends Record<string, unknown>>(parsers: {
    [K in keyof T]: Parser<T[K]>;
}): Parser<T>;
export function permutation(
    ...args: Parser[] | [Record<string, Parser>]
): Parser<unknown> {
    // One argument that is not a parser is the object form.
    const byKey =
        args.length === 1 && typeof args[0] !== 'function' ? args[0] : null;
    const keys = byKey ? Object.keys(byKey) : null;
    const parsers = byKey ? Object.values(byKey) : (args as Parser[]);

    return create((input, index = 0, ctx) => {
        const results: unknown[] = parsers.map(() => null);
        const pending = parsers.map((_, position) => position);
        let at = index;

        while (pending.length > 0) {
            const empty = new Map<number, unknown>();
            let expected: readonly string[] = NONE;
            let taken = -1;

            for (let i = 0; i < pending.length; i++) {
                const result: Result<unknown> = parsers[pending[i]](
                    input,
                    at,
                    ctx,
                );
                if (result.ok && result.index !== at) {
                    results[pending[i]] = result.value;
                    at = result.index;
                    taken = i;
                    break;
                }

                if (result.ok) {
                    empty.set(pending[i], result.value);
                } else if (result.index === at) {
                    expected = union(expected, result.expected);
                }
            }

            if (taken !== -1) {
                pending.splice(taken, 1);
                continue;
            }

            // Nothing more can be consumed: what is left must match nothing.
            if (empty.size < pending.length) {
                return { ok: false, index: at, expected };
            }

            for (const [position, value] of empty) results[position] = value;
            break;
        }

        const value = keys
            ? Object.fromEntries(keys.map((key, i) => [key, results[i]]))
            : results;

        return success(value, at);
    });
}
