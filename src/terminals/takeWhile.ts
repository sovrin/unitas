import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse characters while a predicate holds. Never fails, and may match nothing.
 *
 * @example
 * takeWhile((c) => c !== 'x')('abcx') // { ok: true, value: 'abc', index: 3 }
 * takeWhile((c) => c !== 'x')('xyz') // { ok: true, value: '', index: 0 }
 */
export const takeWhile = (predicate: (char: string) => boolean) => {
    return create<string>((input, index = 0) => {
        let end = index;
        while (end < input.length && predicate(input[end])) {
            end++;
        }

        return success(input.slice(index, end), end);
    });
};
