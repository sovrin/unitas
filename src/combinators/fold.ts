import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success, type Success } from '../core/success';
import { many } from './many';

/**
 * Fold zero or more occurrences into a single value as they are parsed, such as summing or reducing them.
 *
 * @example
 * fold(digit, 0, (acc, d) => acc + d)('123') // { ok: true, value: 6, index: 3 }
 */
export const fold = <T, U>(
    parser: Parser<T>,
    initial: U,
    folder: (acc: U, item: T) => U,
): Parser<U> => {
    return create<U>((input, index = 0, ctx) => {
        const result = many(parser)(input, index, ctx) as Success<T[]>;

        return success(result.value.reduce(folder, initial), result.index);
    });
};
