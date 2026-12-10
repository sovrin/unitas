import { map } from '../combinators/map';
import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = map(regex(/-?\d+\.\d+/, 'float'), (match: string) =>
    parseFloat(match),
);

/**
 * Parse a floating point number.
 *
 * @example
 * float('1.23') // { ok: true, value: 1.23, index: 4 }
 * float('-2.5') // { ok: true, value: -2.5, index: 4 }
 * float('1.23abc') // { ok: true, value: 1.23, index: 4 }
 * float('12') // { ok: false, index: 0, expected: ['float'] }
 */
export const float = create<number>(parser);
