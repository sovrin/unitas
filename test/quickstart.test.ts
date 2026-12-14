import { describe, it, expect, expectTypeOf } from 'vitest';

import { grammar, run, type Parser } from '../src';
import {
    bracketed,
    choice,
    flag,
    map,
    node,
    optional,
    outer,
    parenthesized,
    quoted,
    right,
    separatedBy,
    sequence,
    value,
} from '../src/combinators';
import { bool, letters, nl, rest } from '../src/primitives';
import { char, oneOf, string, regex, token } from '../src/terminals';
import { pick } from '../src/utils';
import { digits } from './helpers';

describe('quick start', () => {
    describe('commit message parser', () => {
        const kind = oneOf(['feat', 'fix', 'docs', 'refactor']);
        const scope = optional(parenthesized(regex(/[\w-]+/)));
        const breaking = flag(char('!'));
        const subject = right(token(':'), rest);

        const commit = node('commit', { kind, scope, breaking, subject });

        it('parse correctly', () => {
            expectTypeOf(commit).toEqualTypeOf<
                Parser<
                    { type: 'commit' } & {
                        kind: 'feat' | 'fix' | 'docs' | 'refactor';
                        scope: string | null;
                        breaking: boolean;
                        subject: string;
                    }
                >
            >();
            expect(
                run(
                    commit,
                    'fix(combinators)!: unless fails when its condition is true',
                ),
            ).toEqual({
                type: 'commit',
                kind: 'fix',
                scope: 'combinators',
                breaking: true,
                subject: 'unless fails when its condition is true',
            });
        });

        it('reports a missing colon', () => {
            expect(() => run(commit, 'feat(site) theme toggle')).toThrow(
                [
                    `1:11 expected '!' or ':', found ' '`,
                    '  1 | feat(site) theme toggle',
                    '    |           ^',
                ].join('\n'),
            );
        });
    });

    describe('json value parser', () => {
        const json = grammar({
            value: (p) => choice(p.string, p.number, p.bool, p.null),
            string: () => quoted(letters),
            number: () => digits,
            bool: () => bool,
            null: () => value(string('null'), null),
        });

        it('parse correctly', () => {
            {
                const result = run(json.value, '"hello"');
                expect(result).toEqual('hello');
            }
            {
                const result = run(json.value, '42');
                expect(result).toEqual(42);
            }
            {
                const result = run(json.value, 'true');
                expect(result).toEqual(true);
            }
            {
                const result = run(json.value, 'null');
                expect(result).toEqual(null);
            }
        });
    });

    describe('query string parser', () => {
        type Query = {
            params: Record<string, string>;
            param: [string, string];
            key: string;
            value: string;
        };

        const query = grammar<Query>({
            params: (p) =>
                map(separatedBy(p.param, char('&')), (pairs) =>
                    Object.fromEntries(pairs),
                ),
            param: (p) => outer(p.key, char('='), p.value),
            key: () => letters,
            value: () => letters,
        });

        it('parse correctly', () => {
            const result = run(query.params, 'foo=bar&baz=qux');
            expect(result).toEqual({ foo: 'bar', baz: 'qux' });
        });
    });

    describe('ini parser', () => {
        const ini = grammar({
            section: (p) =>
                map(
                    sequence(bracketed(p.name), nl, p.entry),
                    pick(0, 2),
                    ([name, entry]) => ({ name, entry }),
                ),
            name: () => letters,
            entry: (p) => outer(p.key, char('='), p.value),
            key: () => letters,
            value: () => regex(/^[^\n]+/),
        });

        it('parse correctly', () => {
            const result = run(ini.section, '[database]\nhost=localhost');
            expect(result).toEqual({
                name: 'database',
                entry: ['host', 'localhost'],
            });
        });
    });
});
