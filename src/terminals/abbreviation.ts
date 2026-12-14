import { failure, reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse a word from a list, or an unambiguous start of one, and return the full
 * word. An exact match wins; `minLength` sets the shortest start allowed and
 * `ignoreCase` ignores case. It does not check what follows the word: wrap it
 * in `term` for that.
 *
 * @example
 * abbreviation(['todo', 'til', 'done'])('do it') // { ok: true, value: 'done', index: 2 }
 * abbreviation(['todo', 'til', 'done'])('t it') // { ok: false, index: 0, expected: ["'todo'", "'til'"] }
 * abbreviation(['to', 'todo'])('to') // { ok: true, value: 'to', index: 2 }
 * abbreviation(['todo'], { ignoreCase: true })('TO') // { ok: true, value: 'todo', index: 2 }
 * abbreviation(['june', 'july'], { minLength: 3 })('ju') // { ok: false, index: 0, expected: ["'june'", "'july'"] }
 */
export const abbreviation = <W extends string>(
    words: readonly W[],
    {
        ignoreCase = false,
        minLength = 1,
    }: { ignoreCase?: boolean; minLength?: number } = {},
) => {
    const fold = (text: string) => (ignoreCase ? text.toLowerCase() : text);
    const folded = words.map(fold);
    const listed = words.map((word) => `'${word}'`);
    const run = /[a-z]+/iy;

    return create<W>((input, index = 0, ctx) => {
        run.lastIndex = index;
        const [letters] = run.exec(input) ?? [];
        if (!letters) return reject(ctx, index, listed);

        const typed = fold(letters);
        const end = index + letters.length;
        const exact = folded.indexOf(typed);
        if (exact !== -1) return success(words[exact], end);

        const candidates = words.filter((_, i) => folded[i].startsWith(typed));
        if (candidates.length === 1 && letters.length >= minLength) {
            return success(candidates[0], end);
        }

        return candidates.length > 0
            ? failure(ctx, index, ...candidates.map((word) => `'${word}'`))
            : reject(ctx, index, listed);
    });
};
