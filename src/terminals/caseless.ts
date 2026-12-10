import { reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse a specific string, ignoring case.
 *
 * The value is the string as written in the grammar, not as it appeared in
 * the input, so `SELECT`, `select` and `Select` all come back the same and
 * keep their literal type.
 *
 * @example
 * caseless('select')('SELECT *') // { ok: true, value: 'select', index: 6 }
 * caseless('select')('Select *') // { ok: true, value: 'select', index: 6 }
 */
export const caseless = <S extends string>(str: S) => {
    const described = [`'${str}' in any case`];
    const lower = str.toLowerCase();
    const { length } = str;

    return create<S>((input, index = 0, ctx) => {
        return input.slice(index, index + length).toLowerCase() === lower
            ? success(str, index + length)
            : reject(ctx, index, described);
    });
};
