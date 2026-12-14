import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[a-zA-Z0-9]+/, 'alphanumeric character');

/**
 * Parse one or more ASCII letters or digits as a string.
 *
 * @example
 * alphaNums('placeholder') // { ok: true, value: 'placeholder', index: 11 }
 */
export const alphaNums = create<string>(parser);
