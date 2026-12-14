import { create } from '../core/parser';
import { takeWhile } from '../terminals/takeWhile';

const parser = takeWhile((c) => c !== '\n' && c !== '\r');

/**
 * Parse the rest of the current line, without its line break. Never fails: an
 * empty line gives `''`.
 *
 * @example
 * line('hello\nworld') // { ok: true, value: 'hello', index: 5 }
 * line('\nnext') // { ok: true, value: '', index: 0 }
 */
export const line = create<string>(parser);
