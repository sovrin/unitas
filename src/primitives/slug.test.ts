import { describe, it } from 'vitest';

import { assertFailure, assertSuccess } from '../../test/utils';
import { slug } from './slug';

describe('slug', () => {
    it.each([
        ['foo', 3],
        ['a', 1],
        ['_', 1],
        ['123f', 4],
        ['foo-bar', 7],
        ['foo_bar', 7],
        ['_private', 8],
        ['foo-bar_baz', 11],
        ['My-Post-42', 10],
    ])('should parse %s whole', (input, index) => {
        assertSuccess<string>(slug(input), input, index);
    });

    it('should accept letters and digits of any script', () => {
        assertSuccess<string>(slug('größe-straße'), 'größe-straße', 12);
        assertSuccess<string>(slug('日本-2'), '日本-2', 4);
    });

    it('should accept combining marks, as in a decomposed é', () => {
        const decomposed = 'café';

        assertSuccess<string>(slug(decomposed), decomposed, 5);
    });

    it('should stop before a trailing hyphen', () => {
        assertSuccess<string>(slug('foo-'), 'foo', 3);
    });

    it('should stop before a doubled hyphen', () => {
        assertSuccess<string>(slug('foo--bar'), 'foo', 3);
    });

    it('should stop at other characters', () => {
        assertSuccess<string>(slug('foo.bar'), 'foo', 3);
        assertSuccess<string>(slug('foo bar'), 'foo', 3);
    });

    it('should parse at an offset', () => {
        assertSuccess<string>(slug('id: my-post', 4), 'my-post', 11);
    });

    it.each(['', '-', '-5', '--x', '.foo'])(
        'should fail on %j, naming a slug',
        (input) => {
            assertFailure<string>(slug(input), 0, ['slug']);
        },
    );
});
