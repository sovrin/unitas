import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[a-z]+/, 'lowercase letter');

/**
 * Parse one or more lowercase ASCII letters as a string.
 *
 * @example
 * lowercases('placeholder') // { ok: true, value: 'placeholder', index: 11 }
 */
export const lowercases = create<string>(parser);
