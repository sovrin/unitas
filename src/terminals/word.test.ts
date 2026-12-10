import { describe, expect, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { parse } from '../core/parse';
import { word } from './word';

describe('word', () => {
    it('should parse whole words with word boundaries', () => {
        {
            const parser = word('test');
            const result = parser('test abc');

            assertSuccess<string>(result, 'test', 5);
        }
        {
            const parser = word('hello');
            const result = parser('hello world');

            assertSuccess<string>(result, 'hello', 6);
        }
    });

    it('should fail when word is part of larger word', () => {
        {
            const parser = word('test');
            const result = parser('testing');

            assertFailure<string>(result);
        }
        {
            const parser = word('cat');
            const result = parser('category');

            assertFailure<string>(result);
        }
    });

    it('should work with punctuation following', () => {
        {
            const parser = word('test');
            const result = parser('test!');

            assertSuccess<string>(result, 'test', 4);
        }
        {
            const parser = word('word');
            const result = parser('word.');

            assertSuccess<string>(result, 'word', 4);
        }
    });

    it('should name the missing word boundary in readable terms', () => {
        assertFailure<string>(word('let')('let1'), 3, ['end of word']);
        expect(parse(word('let'), 'let1')).toMatchObject({
            message: expect.stringMatching(
                /^1:4 expected end of word, found '1'/,
            ),
        });
    });
});
