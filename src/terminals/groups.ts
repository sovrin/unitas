import { reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Matches exactly like {@link regex} and hands the match to `pick` for the
 * value. Groups that took no part in the match are `undefined` at runtime,
 * though TypeScript types them as `string`; they become `null`, as with
 * {@link optional}.
 */
const capture = <T>(
    pattern: RegExp,
    expected: string | undefined,
    pick: (match: RegExpExecArray) => T,
) => {
    if (pattern.global) {
        throw new Error('Global flag is not supported in regex parsers');
    }

    const source =
        pattern.source.startsWith('^') && !pattern.multiline
            ? pattern.source.slice(1)
            : pattern.source;
    const sticky = new RegExp(source, pattern.flags.replace('y', '') + 'y');
    const described = [expected ?? `/${source}/`];

    return create<T>((input, index = 0, ctx) => {
        sticky.lastIndex = index;
        const match = sticky.exec(input);

        return match
            ? success(pick(match), index + match[0].length)
            : reject(ctx, index, described);
    });
};

/**
 * Parse with a regular expression and return its capture groups instead of
 * the whole match, such as a date split into year, month and day. Matching is
 * the same as {@link regex}.
 *
 * @example
 * groups(/(\d{4})-(\d{2})-(\d{2})/)('2026-10-02') // { ok: true, value: ['2026', '10', '02'], index: 10 }
 * groups(/(\d+)([dw])?/)('3x') // { ok: true, value: ['3', null], index: 1 }
 * groups(/(\d+)/)('x') // { ok: false, index: 0, expected: ['/(\\d+)/'] }
 */
export const groups = (pattern: RegExp, expected?: string) =>
    capture<(string | null)[]>(pattern, expected, (match) =>
        match.slice(1).map((group) => group ?? null),
    );

/**
 * Parse with a regular expression and return its named capture groups. A
 * pattern without named groups gives `{}`.
 *
 * @example
 * namedGroups(/(?<count>\d+)(?<unit>[dw])/)('3d') // { ok: true, value: { count: '3', unit: 'd' }, index: 2 }
 * namedGroups(/(?<count>\d+)(?<unit>[dw])?/)('3') // { ok: true, value: { count: '3', unit: null }, index: 1 }
 */
export const namedGroups = (pattern: RegExp, expected?: string) =>
    capture<Record<string, string | null>>(pattern, expected, (match) =>
        Object.fromEntries(
            Object.entries(match.groups ?? {}).map(([name, group]) => [
                name,
                group ?? null,
            ]),
        ),
    );
