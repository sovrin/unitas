import { describe, expect, it } from 'vitest';

import { optionalPermutation, refine, right, term } from '../src/combinators';
import { abbreviation, char, regex } from '../src/terminals';

/**
 * The prefix syntax of a developer journal entry — `/todo !high >fri text` —
 * which these exports were written for. It should keep working as one piece.
 */
const TAGS = ['todo', 'til', 'done'];
const PRIORITY_NAMES = ['low', 'medium', 'high'];
const DUE_WORDS: Record<string, string> = { fri: 'friday', '3d': 'in 3 days' };

const TAG = right(char('/'), term(abbreviation(TAGS, { ignoreCase: true })));
const PRIORITY = right(
    char('!'),
    term(abbreviation(PRIORITY_NAMES, { ignoreCase: true })),
);
const DUE = right(
    char('>'),
    term(refine(regex(/\S+/), (word) => DUE_WORDS[word], 'due date')),
);
const PREFIXES = optionalPermutation({
    tag: TAG,
    priority: PRIORITY,
    due: DUE,
});

describe('journal entry prefixes', () => {
    it('should read every prefix and stop at the text', () => {
        expect(PREFIXES('/todo !high >fri @10:30 call Sam')).toEqual({
            ok: true,
            value: { tag: 'todo', priority: 'high', due: 'friday' },
            index: 17,
        });
    });

    it('should take prefixes in any order, abbreviated, in any case', () => {
        expect(PREFIXES('>3d /DO text')).toEqual({
            ok: true,
            value: { tag: 'done', priority: null, due: 'in 3 days' },
            index: 8,
        });
    });

    it('should leave out a prefix that does not resolve', () => {
        expect(PREFIXES('/t >someday text')).toEqual({
            ok: true,
            value: { tag: null, priority: null, due: null },
            index: 0,
        });
    });

    it('should not take a prefix glued to more text', () => {
        expect(PREFIXES('/todo/x').value).toEqual({
            tag: null,
            priority: null,
            due: null,
        });
    });
});
