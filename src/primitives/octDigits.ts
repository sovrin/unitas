import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[0-7]+/, 'octal digit');

/**
 * Parse one or more octal digits as a string.
 *
 * @example
 * octDigits('755rest') // { ok: true, value: '755', index: 3 }
 */
export const octDigits = create<string>(parser);
