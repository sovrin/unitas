import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Get the current offset, without consuming input. Pair it with `locate` to
 * give a parsed node its line and column.
 *
 * @example
 * position('abc') // { ok: true, value: 0, index: 0 }
 * right(string('ab'), position)('abc') // { ok: true, value: 2, index: 2 }
 */
export const position = create<number>((_input, index = 0) =>
    success(index, index),
);
