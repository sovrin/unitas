import { describe, expect, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { takeUntil } from './takeUntil';

describe('takeUntil', () => {
    it('should take characters up to the text without consuming it', () => {
        assertSuccess<string>(takeUntil(':')('host: x'), 'host', 4);
    });

    it('should find a text longer than one character', () => {
        assertSuccess<string>(takeUntil(' in ')('a b in c'), 'a b', 3);
    });

    it('should match nothing when the text comes first', () => {
        assertSuccess<string>(takeUntil(':')(':x'), '', 0);
    });

    it('should start from the given index', () => {
        assertSuccess<string>(takeUntil(':')('a:b:c', 2), 'b', 3);
    });

    it('should fail where it started when the text never follows', () => {
        assertFailure(takeUntil(':')('ab host', 3), 3, [
            "text followed by ':'",
        ]);
    });

    it('should throw for an empty text', () => {
        expect(() => takeUntil('')).toThrow();
    });
});
