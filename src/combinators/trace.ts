import type { Parser } from '../core/parser';

import { create } from '../core/parser';

/**
 * Log every attempt of a parser without changing its result. Use it to see
 * which branch ran and where it stopped. Logs to `console.error` unless you
 * pass `log`.
 *
 * @example
 * const lines = [];
 * trace('num', digits, (line) => lines.push(line))('12') // { ok: true, value: 12, index: 2 }
 * lines // ['num @0 "12" → ok 12 @2']
 */
export const trace = <T>(
    name: string,
    parser: Parser<T>,
    log: (line: string) => void = console.error,
) => {
    return create<T>((input, index = 0, ctx) => {
        const result = parser(input, index, ctx);
        const at = `${name} @${index} ${JSON.stringify(input.slice(index, index + 12))}`;

        log(
            result.ok
                ? `${at} → ok ${JSON.stringify(result.value) ?? String(result.value)} @${result.index}`
                : `${at} → failed @${result.index}, expected ${result.expected.join(' | ') || 'something else'}`,
        );

        return result;
    });
};
