import { map } from '../combinators/map';
import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = map(regex(/[0-9]+/, 'digit'), (match: string) =>
    parseInt(match, 10),
);

/**
 * Parse one or more digits and return them as a number.
 *
 * @example
 * digits('123') // { ok: true, value: 123, index: 3 }
 */
export const digits = create<number>(parser);
