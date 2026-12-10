import { describe, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { caseless } from './caseless';

describe('caseless', () => {
    it('should match the string in any case', () => {
        const parser = caseless('select');

        assertSuccess<'select'>(parser('select'), 'select', 6);
        assertSuccess<'select'>(parser('SELECT'), 'select', 6);
        assertSuccess<'select'>(parser('sElEcT'), 'select', 6);
    });

    it('should return the string as written in the grammar', () => {
        assertSuccess<'Content-Type'>(
            caseless('Content-Type')('content-type: x'),
            'Content-Type',
            12,
        );
    });

    it('should match at an offset', () => {
        assertSuccess<'from'>(caseless('from')('x FROM', 2), 'from', 6);
    });

    it('should fail on a different string', () => {
        assertFailure<'select'>(caseless('select')('delete'), 0, [
            "'select' in any case",
        ]);
    });

    it('should fail when the input is too short', () => {
        assertFailure<'select'>(caseless('select')('sel'), 0);
    });

    it('should leave characters other than letters exact', () => {
        assertFailure<'a-b'>(caseless('a-b')('a_b'), 0);
    });
});
