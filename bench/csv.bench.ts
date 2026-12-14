import { deepEqual } from 'node:assert/strict';
import { bench, describe } from 'vitest';

import { run } from '../src';
import { choice, map, separatedBy } from '../src/combinators';
import { nl } from '../src/primitives';
import { char, regex } from '../src/terminals';
import { random, sizes } from './random';

const field = choice(
    map(regex(/"[^"]*"/, 'quoted field'), (s) => s.slice(1, -1)),
    regex(/[^,\n"]*/, 'field'),
);

const csv = separatedBy(separatedBy(field, char(',')), nl);

const words = ['alpha', 'beta', 'gamma', '42', '3.14', 'a, b', ''];

const generate = (size: number) => {
    const next = random(size);
    const rows: string[][] = [];
    let length = 0;

    while (length < size) {
        const row = Array.from(
            { length: 5 },
            () => words[Math.floor(next() * words.length)],
        );
        rows.push(row);
        length += row.join(',').length + 1;
    }

    const text = rows
        .map((row) =>
            row
                .map((cell) => (cell.includes(',') ? `"${cell}"` : cell))
                .join(','),
        )
        .join('\n');

    return { rows, text };
};

for (const size of sizes) {
    const { rows, text } = generate(size);
    deepEqual(run(csv, text), rows);

    describe(`csv ~${size} B`, () => {
        bench('unitas', () => {
            run(csv, text);
        });
    });
}
