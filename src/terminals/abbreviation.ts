import { failure, reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse a word from a list, or an unambiguous start of one, and return the
 * word as spelled in the list: with `todo`, `til` and `done` listed, `do` is
 * `done`, while `t` could be either and fails. Common in command-style input.
 *
 * Reads the run of ASCII letters at the offset. An exact match wins, even when
 * it also starts a longer word. Otherwise the run must be at least `minLength`
 * long and start exactly one word. A failure names the words the run could
 * have been, or the whole list. It does not check what follows the run; wrap
 * it in {@link term} for that.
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
