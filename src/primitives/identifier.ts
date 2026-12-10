import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[a-zA-Z_][a-zA-Z0-9_]*/, 'identifier');

/**
 * Parse an identifier, such as a variable or function name — starts with letter or underscore, no leading digit, no hyphen.
 *
 * @example
 * identifier('variable_name') // { ok: true, value: 'variable_name', index: 13 }
 * identifier('1st') // { ok: false, index: 0, expected: ['identifier'] }
 */
export const identifier = create(parser);
