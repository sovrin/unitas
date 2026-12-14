import { type Context } from './context';
import { type Result } from './result';

export type Parser<T = unknown> = (
    input: string,
    index?: number,
    ctx?: Context,
) => Result<T>;

/**
 * Create a parser from a function of `input`, `index` and `ctx`. Return
 * `success` or `failure` from it, and pass `ctx` to every parser you call so
 * their expectations reach the error message.
 *
 * @example
 * create((input, index = 0) => success('parsed', index + 6))('hello world') // { ok: true, value: 'parsed', index: 6 }
 */
export const create = <T>(parserFn: Parser<T>): Parser<T> => {
    return parserFn;
};
