import { create } from '../core/parser';
import { regex } from '../terminals/regex';

// Letters (any script), combining marks, digits and `_`, joined by single hyphens.
const parser = regex(/[\p{L}\p{M}\p{N}_]+(?:-[\p{L}\p{M}\p{N}_]+)*/u, 'slug');

/**
 * Parse a slug: letters, digits and underscores joined by single hyphens, such
 * as `my-post-42`, `größe` or `foo_bar`. A hyphen never starts, ends or
 * doubles up, so `-5` is left for `number` and `foo-` stops before the hyphen.
 * Unlike `identifier`, a slug may contain hyphens and start with a digit.
 *
 * @example
 * slug('my-post-42') // { ok: true, value: 'my-post-42', index: 10 }
 * slug('foo- bar') // { ok: true, value: 'foo', index: 3 }
 * slug('-5') // { ok: false, index: 0, expected: ['slug'] }
 */
export const slug = create(parser);
