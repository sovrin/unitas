import { create } from '../core/parser';
import { regex } from '../terminals/regex';

const parser = regex(/ +/, 'space');

/**
 * Parse one or more spaces as a string.
 *
 * @example
 * spaces('   abc') // { ok: true, value: '   ', index: 3 }
 */
export const spaces = create<string>(parser);
