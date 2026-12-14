import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[a-zA-Z]+/, 'letter');

/**
 * Parse one or more ASCII letters as a string.
 *
 * @example
 * letters('placeholder') // { ok: true, value: 'placeholder', index: 11 }
 */
export const letters = create<string>(parser);
