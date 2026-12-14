import type { Parser } from '../core/parser';

import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Run a parser only when `condition` is false; otherwise succeed with `null`.
 *
 * @example
 * unless(false, string('hello'))('hello') // { ok: true, value: 'hello', index: 5 }
 * unless(true, string('hello'))('hello') // { ok: true, value: null, index: 0 }
 */
export const unless = <T>(condition: boolean, parser: Parser<T>) => {
    return create<T | null>((input, index = 0, ctx) => {
        return !condition ? parser(input, index, ctx) : success(null, index);
    });
};
