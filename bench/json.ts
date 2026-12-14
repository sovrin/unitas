import { grammar, type Parser } from '../src';
import {
    choice,
    inner,
    lexeme,
    left,
    map,
    right,
    separatedBy,
    sequence,
    value,
} from '../src/combinators';
import { regex, token } from '../src/terminals';
import { random } from './random';

export type Json =
    | null
    | boolean
    | number
    | string
    | Json[]
    | { [key: string]: Json };

const string = lexeme(
    map(regex(/"(?:[^"\\]|\\.)*"/, 'string'), (s) => JSON.parse(s) as string),
);

const number = lexeme(
    map(regex(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/, 'number'), Number),
);

const rules = grammar<{
    value: Json;
    array: Json[];
    object: { [key: string]: Json };
}>({
    value: (p) =>
        choice(
            p.object,
            p.array,
            string,
            number,
            value(token('true'), true),
            value(token('false'), false),
            value(token('null'), null),
        ),
    array: (p) =>
        inner(token('['), separatedBy(p.value, token(',')), token(']')),
    object: (p) =>
        map(
            inner(
                token('{'),
                separatedBy(
                    sequence(left(string, token(':')), p.value),
                    token(','),
                ),
                token('}'),
            ),
            Object.fromEntries,
        ),
});

export const json: Parser<Json> = right(regex(/\s*/), rules.value);

const words = ['alpha', 'beta', 'gamma', 'delta', 'tab\there', 'quote"d'];

// Pretty-printed records, so whitespace handling is part of the cost.
export const generate = (size: number): string => {
    const next = random(size);
    const pick = <T>(items: readonly T[]) =>
        items[Math.floor(next() * items.length)];

    const records: Json[] = [];
    let length = 0;

    while (length < size) {
        const record = {
            id: records.length,
            name: pick(words),
            active: next() > 0.5,
            score: Math.round(next() * 10_000) / 100,
            tags: [pick(words), pick(words)],
            parent: next() > 0.7 ? null : { id: Math.floor(next() * 100) },
        };
        records.push(record);
        length += JSON.stringify(record, null, 2).length;
    }

    return JSON.stringify(records, null, 2);
};
