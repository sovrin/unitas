import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[a-zA-Z_][a-zA-Z0-9_]*/, 'identifier');

/**
 * Parse an identifier: an ASCII letter or underscore, then letters, digits or
 * underscores. Use it for a variable or function name; for names with hyphens,
 * use `slug`.
 *
 * @example
 * identifier('variable_name') // { ok: true, value: 'variable_name', index: 13 }
 * identifier('1st') // { ok: false, index: 0, expected: ['identifier'] }
 */
export const identifier = create(parser);
