import { reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse with a regular expression, anchored at the current offset. A leading
 * `^` is ignored unless the pattern is multiline, and the global flag throws.
 * Only the first `^` is removed: write `/^(?:a|b)/`, not `/^a|^b/`.
 *
 * @example
 * regex(/^\w+/)('hello world') // { ok: true, value: 'hello', index: 5 }
 */
export const regex = <T = string>(pattern: RegExp, expected?: string) => {
    if (pattern.global) {
        throw new Error('Global flag is not supported in regex parsers');
    }

    const source =
        pattern.source.startsWith('^') && !pattern.multiline
            ? pattern.source.slice(1)
            : pattern.source;
    const flags = pattern.flags.replace('y', '') + 'y';
    const sticky = new RegExp(source, flags);
    const described = [expected ?? `/${source}/`];

    return create<T>((input, index = 0, ctx) => {
        sticky.lastIndex = index;
        const match = sticky.exec(input);

        return match
            ? success<T>(match[0] as T, index + match[0].length)
            : reject(ctx, index, described);
    });
};
