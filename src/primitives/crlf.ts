import { create } from '../core/parser';
import { string } from '../terminals/string';

const parser = string('\r\n');

/**
 * Parse a CRLF line ending, `\r\n`.
 *
 * @example
 * crlf('\r\nabc') // { ok: true, value: '\r\n', index: 2 }
 */
export const crlf = create<string>(parser);
