import { create, type Parser } from './parser';

/**
 * Defer creating a parser until it first runs, so it can refer to itself. For
 * rules that refer to each other, use `grammar`.
 *
 * @example
 * lazy(() => char('a'))('abc') // { ok: true, value: 'a', index: 1 }
 */
export const lazy = <T>(thunk: () => Parser<T>) => {
    let parser: Parser<T> | undefined;

    return create<T>((input, index = 0, ctx) =>
        (parser ??= thunk())(input, index, ctx),
    );
};
