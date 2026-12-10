import { reject } from '../core/failure';
import { create } from '../core/parser';
import { success } from '../core/success';

/**
 * Parse one string from a set of strings.
 *
 * The longest matching candidate wins, whatever order they are listed in, so
 * `==` is read whole instead of stopping at `=`.
 *
 * @example
 * oneOf(['hello', 'hell', 'help'])('helpful') // { ok: true, value: 'help', index: 4 }
 * oneOf(['=', '=='])('==') // { ok: true, value: '==', index: 2 }
 * oneOf(['+=', '+'])('+=1') // { ok: true, value: '+=', index: 2 }
 */
export const oneOf = <S extends string>(strings: readonly [S, ...S[]]) => {
    const described = strings.map((s) => `'${s}'`);

    // A shorter candidate tried first would shadow every longer one it prefixes.
    const longestFirst = [...strings].sort((a, b) => b.length - a.length);

    return create<S>((input, index = 0, ctx) => {
        for (const str of longestFirst) {
            if (input.startsWith(str, index)) {
                return success(str, index + str.length);
            }
        }

        return reject(ctx, index, described);
    });
};
