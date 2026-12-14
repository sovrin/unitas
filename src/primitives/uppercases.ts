import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[A-Z]+/, 'uppercase letter');

/**
 * Parse one or more uppercase ASCII letters as a string.
 *
 * @example
 * uppercases('ABCdef') // { ok: true, value: 'ABC', index: 3 }
 */
export const uppercases = create<string>(parser);
