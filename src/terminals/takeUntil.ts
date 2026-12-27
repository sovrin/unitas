import { reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse the text up to a delimiter, without consuming it. Fails if the delimiter
 * never follows.
 *
 * @example
 * takeUntil(':')('host: x') // { ok: true, value: 'host', index: 4 }
 * takeUntil(' in ')('a b in c') // { ok: true, value: 'a b', index: 3 }
 * takeUntil(':')('host') // { ok: false, index: 0, expected: ["text followed by ':'"] }
 */
export const takeUntil = (delimiter: string) => {
    if (delimiter === '') {
        throw new Error('takeUntil needs a non-empty delimiter');
    }
    const described = [`text followed by '${delimiter}'`];

    return create<string>((input, index = 0, ctx) => {
        const end = input.indexOf(delimiter, index);

        return end === -1
            ? reject(ctx, index, described)
            : success(input.slice(index, end), end);
    });
};
