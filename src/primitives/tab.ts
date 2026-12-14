import { create } from '../core/parser';
import { char } from '../terminals/char';

const parser = char('\t');

/**
 * Parse a single tab character.
 *
 * @example
 * tab('\ttext') // { ok: true, value: '\t', index: 1 }
 */
export const tab = create<string>(parser);
