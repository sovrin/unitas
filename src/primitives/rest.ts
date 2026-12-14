import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse everything left in the input. Never fails: at the end it gives `''`.
 *
 * @example
 * rest('abc') // { ok: true, value: 'abc', index: 3 }
 * rest('') // { ok: true, value: '', index: 0 }
 */
export const rest = create<string>((input, index = 0) =>
    success(input.slice(index), input.length),
);
