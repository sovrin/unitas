import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/\s+/, 'whitespace');

/**
 * Parse one or more whitespace characters as a string.
 *
 * @example
 * whitespaces(' \t\nabc') // { ok: true, value: ' \t\n', index: 3 }
 */
export const whitespaces = create<string>(parser);
