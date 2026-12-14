import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/[0-9a-fA-F]+/, 'hex digit');

/**
 * Parse one or more hexadecimal digits as a string.
 *
 * @example
 * hexDigits('deadbeef') // { ok: true, value: 'deadbeef', index: 8 }
 */
export const hexDigits = create<string>(parser);
