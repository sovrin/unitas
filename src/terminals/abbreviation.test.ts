import { describe, expectTypeOf, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { type Parser } from '../core/parser';
import { abbreviation } from './abbreviation';

const commands = abbreviation(['todo', 'til', 'done']);

describe('abbreviation', () => {
    it('should match a whole word', () => {
        assertSuccess(commands('til'), 'til', 3);
    });

    it('should expand an unambiguous start to the listed word', () => {
        assertSuccess(commands('do it'), 'done', 2);
        assertSuccess(commands('tod'), 'todo', 3);
    });

    it('should prefer an exact match over a longer word it starts', () => {
        assertSuccess(abbreviation(['to', 'todo'])('to'), 'to', 2);
        assertSuccess(abbreviation(['todo', 'to'])('to'), 'to', 2);
    });

    it('should fail on an ambiguous start, naming the candidates', () => {
        assertFailure(commands('t it'), 0, ["'todo'", "'til'"]);
    });

    it('should fail on an unknown word, naming the whole list', () => {
        assertFailure(commands('xyz'), 0, ["'todo'", "'til'", "'done'"]);
        assertFailure(commands('dones'), 0, ["'todo'", "'til'", "'done'"]);
    });

    it('should fail where no letters start, naming the whole list', () => {
        assertFailure(commands('!done'), 0, ["'todo'", "'til'", "'done'"]);
        assertFailure(commands(''), 0, ["'todo'", "'til'", "'done'"]);
    });

    it('should stop at the end of the letters', () => {
        assertSuccess(abbreviation(['done'])('done!'), 'done', 4);
        assertSuccess(abbreviation(['done'])('do1'), 'done', 2);
    });

    it('should match case-sensitively by default', () => {
        assertFailure(abbreviation(['todo'])('TO'), 0, ["'todo'"]);
    });

    it('should return the listed spelling when ignoring case', () => {
        const tags = abbreviation(['ToDo', 'Done'], { ignoreCase: true });

        assertSuccess(tags('TO'), 'ToDo', 2);
        assertSuccess(tags('done'), 'Done', 4);
    });

    it('should require minLength for a start, but not for a whole word', () => {
        const months = abbreviation(['june', 'july', 'may'], { minLength: 3 });

        assertSuccess(months('jun'), 'june', 3);
        assertFailure(months('ju'), 0, ["'june'", "'july'"]);
        assertFailure(months('ma'), 0, ["'may'"]);
        assertSuccess(months('may'), 'may', 3);
    });

    it('should parse at an offset', () => {
        assertSuccess(commands('/do', 1), 'done', 3);
    });

    it('should type the value as the listed words', () => {
        expectTypeOf(abbreviation(['a', 'b'] as const)).toEqualTypeOf<
            Parser<'a' | 'b'>
        >();
    });
});
