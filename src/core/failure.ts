import { type Context, record } from './context';

export type Failure = { ok: false; index: number; expected: readonly string[] };

/**
 * Create a failed result at an offset and record it in the parse context.
 * Phrase expectations as nouns, such as `digit` or `'{'`.
 *
 * @example
 * failure(undefined, 3, 'digit') // { ok: false, index: 3, expected: ['digit'] }
 */
export const failure = (
    ctx: Context | undefined,
    index: number,
    ...expected: string[]
): Failure => {
    record(ctx, index, expected);

    return { ok: false, index, expected };
};

/**
 * Create a failed result from an expectation list you already have. Unlike
 * `failure`, it allocates no new array, which matters in parsers that fail
 * often.
 *
 * @example
 * const expected = ['digit'];
 * reject(undefined, 3, expected) // { ok: false, index: 3, expected: ['digit'] }
 */
export const reject = (
    ctx: Context | undefined,
    index: number,
    expected: readonly string[],
): Failure => {
    record(ctx, index, expected);

    return { ok: false, index, expected };
};
