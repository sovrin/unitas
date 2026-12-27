// @ts-nocheck
import { describe, it, expect } from 'vitest';

import * as combinators from '../src/combinators';
import * as core from '../src/core';
import * as primitives from '../src/primitives';
import * as terminals from '../src/terminals';
import * as utils from '../src/utils';
import * as helpers from './helpers';

Object.assign(
    globalThis,
    utils,
    combinators,
    terminals,
    core,
    primitives,
    helpers,
);

describe('examples from source', () => {
    describe('combinators', () => {
        it('bind: length-prefixed field.', () => {
            const result0 = bind(digits, (n) => take(n))('3abc');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 4 });
        });

        it('braced: Parse content between `{` and `}`.', () => {
            const result0 = braced(string('hi'))('{hi}');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 4 });
        });

        it('bracketed: Parse content between `[` and `]`.', () => {
            const result0 = bracketed(string('hi'))('[hi]');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 4 });
        });

        it('chainLeft: `(1-2)-3`. Succeeds with `null` when there is no term.', () => {
            const result0 = chainLeft(digits, operation)('1+2+3');
            expect(result0).toEqual({ ok: true, value: 6, index: 5 });
            const result1 = chainLeft(digits, operation)('');
            expect(result1).toEqual({ ok: true, value: null, index: 0 });
        });

        it('chainLeft1: `(1-2)-3`.', () => {
            const result0 = chainLeft1(digits, operation)('1+2+3');
            expect(result0).toEqual({ ok: true, value: 6, index: 5 });
            const result1 = chainLeft1(digits, operation)('8/2*3');
            expect(result1).toEqual({ ok: true, value: 12, index: 5 });
        });

        it('chainRight: `2^(3^2)`. Succeeds with `null` when there is no term.', () => {
            const result0 = chainRight(digits, operation)('1+2+3');
            expect(result0).toEqual({ ok: true, value: 6, index: 5 });
            const result1 = chainRight(digits, operation)('');
            expect(result1).toEqual({ ok: true, value: null, index: 0 });
        });

        it('chainRight1: `2^(3^2)`.', () => {
            const result0 = chainRight1(digits, operation)('1+2+3');
            expect(result0).toEqual({ ok: true, value: 6, index: 5 });
        });

        it('choice: lists what each one expected.', () => {
            const result0 = choice(string('hello'), string('world'))('hello');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
        });

        it("concat: Join a parser's list of strings into one string, with an optional separator.", () => {
            const result0 = concat(many(letter))('abc123');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 3 });
            const result1 = concat(many(letter), '-')('abc123');
            expect(result1).toEqual({ ok: true, value: 'a-b-c', index: 3 });
        });

        it('consume: Parse and ignore the parsed value, returning `null`.', () => {
            const result0 = consume(string('hello'))('hello world');
            expect(result0).toEqual({ ok: true, value: null, index: 5 });
        });

        it('endBy: Parse zero or more items, each followed by a terminator.', () => {
            const result0 = endBy(string('item'), char(';'))('item;item;item;');
            expect(result0).toEqual({
                ok: true,
                value: ['item', 'item', 'item'],
                index: 15,
            });
        });

        it('endBy1: Parse one or more items, each followed by a terminator.', () => {
            const result0 = endBy1(
                string('item'),
                char(';'),
            )('item;item;item;');
            expect(result0).toEqual({
                ok: true,
                value: ['item', 'item', 'item'],
                index: 15,
            });
        });

        it('exactly: Parse exactly `n` occurrences of a parser.', () => {
            const result0 = exactly(char('a'), 3)('aaa');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 3,
            });
        });

        it("first: Keep the first element of a parser's array result.", () => {
            const result0 = first(sequence(char('a'), digit))('a1bc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 2 });
        });

        it('flag: fails, and consumes nothing when it does not match.', () => {
            const result0 = flag(string('*'))('*abc');
            expect(result0).toEqual({ ok: true, value: true, index: 1 });
            const result1 = flag(string('*'))('abc');
            expect(result1).toEqual({ ok: true, value: false, index: 0 });
        });

        it('fold: sum.', () => {
            const result0 = fold(digit, 0, (acc, d) => acc + d)('123');
            expect(result0).toEqual({ ok: true, value: 6, index: 3 });
        });

        it('fold1: sum.', () => {
            const result0 = fold1(digit, 0, (acc, d) => acc + d)('123');
            expect(result0).toEqual({ ok: true, value: 6, index: 3 });
        });

        it('foldRight: Fold zero or more occurrences into one value, starting from the last one.', () => {
            const result0 = foldRight(digit, 0, (acc, d) => acc + d)('123');
            expect(result0).toEqual({ ok: true, value: 6, index: 3 });
        });

        it('foldRight1: Fold one or more occurrences into one value, starting from the last one.', () => {
            const result0 = foldRight1(digit, 0, (acc, d) => acc + d)('123');
            expect(result0).toEqual({ ok: true, value: 6, index: 3 });
        });

        it('fuse: Parse string parsers in sequence and join their results into one string.', () => {
            const result0 = fuse(char('a'), char('b'), char('c'))('abc');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 3 });
            const result1 = fuse(
                string('hello'),
                char(' '),
                string('world'),
            )('hello world');
            expect(result1).toEqual({
                ok: true,
                value: 'hello world',
                index: 11,
            });
        });

        it('guard: input.', () => {
            const result0 = guard(true, string('hello'))('hello');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
            const result1 = guard(false, string('hello'))('hello');
            expect(result1).toEqual({ ok: false, index: 0, expected: [] });
        });

        it('inner: Parse three parsers in sequence and keep the middle result.', () => {
            const result0 = inner(char('('), string('hi'), char(')'))('(hi)');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 4 });
        });

        it('interleaved: result.', () => {
            const result0 = interleaved(digits, char('+'))('1+2');
            expect(result0).toEqual({ ok: true, value: [1, '+', 2], index: 3 });
        });

        it("last: Keep the last element of a parser's array result.", () => {
            const result0 = last(sequence(char('a'), char('b')))('ab');
            expect(result0).toEqual({ ok: true, value: 'b', index: 2 });
        });

        it('left: Parse two parsers in sequence and keep the left result.', () => {
            const result0 = left(
                string('hello'),
                string('world'),
            )('helloworld');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 10 });
        });

        it('lexeme: Run a parser and skip the whitespace after it.', () => {
            const result0 = lexeme(string('hello'))('hello   world');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 8 });
        });

        it('many: Parse zero or more occurrences of a parser. Never fails.', () => {
            const result0 = many(char('a'))('aaa');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 3,
            });
            const result1 = many(char('a'))('bcd');
            expect(result1).toEqual({ ok: true, value: [], index: 0 });
        });

        it('many1: Parse one or more occurrences of a parser.', () => {
            const result0 = many1(char('a'))('aaa');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 3,
            });
        });

        it('manyAtLeast: Parse at least `n` occurrences of a parser.', () => {
            const result0 = manyAtLeast(char('a'), 2)('aaa');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 3,
            });
        });

        it('manyAtMost: Parse at most `n` occurrences of a parser. Never fails.', () => {
            const result0 = manyAtMost(char('a'), 2)('aaa');
            expect(result0).toEqual({ ok: true, value: ['a', 'a'], index: 2 });
        });

        it('manyBetween: Parse between `min` and `max` occurrences of a parser.', () => {
            const result0 = manyBetween(char('a'), 1, 2)('aaa');
            expect(result0).toEqual({ ok: true, value: ['a', 'a'], index: 2 });
        });

        it('manyTill: too.', () => {
            const result0 = manyTill(char('a'), char('b'))('aaab');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 4,
            });
        });

        it('map: Transform a parsed value with one or more functions.', () => {
            const result0 = map(digits, (n) => n * 2)('21');
            expect(result0).toEqual({ ok: true, value: 42, index: 2 });
        });

        it('node: AST node.', () => {
            const result0 = node('binop', {
                left: digits,
                op: char('+'),
                right: digits,
            })('1+2');
            expect(result0).toEqual({
                ok: true,
                value: { type: 'binop', left: 1, op: '+', right: 2 },
                index: 3,
            });
            const result1 = node('number', { value: digits })('123');
            expect(result1).toEqual({
                ok: true,
                value: { type: 'number', value: 123 },
                index: 3,
            });
        });

        it('not: to rule something out, such as a keyword where a name is expected.', () => {
            const result0 = not(string('hello'))('world');
            expect(result0).toEqual({ ok: true, value: null, index: 0 });
        });

        it("nth: Keep the element at `index` of a parser's array result.", () => {
            const result0 = nth(
                sequence(char('a'), char('b'), char('c')),
                1,
            )('abc');
            expect(result0).toEqual({ ok: true, value: 'b', index: 3 });
        });

        it('operators: `grammar` or `lazy`.', () => {
            const neg = map(char('-'), () => (n) => -n);
            const mul = map(char('*'), () => (l, r) => l * r);
            const add = map(char('+'), () => (l, r) => l + r);
            const result0 = operators(digits, [
                { prefix: neg },
                { left: mul },
                { left: add },
            ])('-1+2*3');
            expect(result0).toEqual({ ok: true, value: 5, index: 6 });
        });

        it('optional: Try a parser and return `null`, consuming nothing, when it does not match.', () => {
            const result0 = optional(string('hello'))('hello');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
            const result1 = optional(string('hello'))('world');
            expect(result1).toEqual({ ok: true, value: null, index: 0 });
        });

        it('optionalConsume: Parse and ignore the value if it matches. Never fails.', () => {
            const result0 = optionalConsume(string('hi'))('hi there');
            expect(result0).toEqual({ ok: true, index: 2 });
        });

        it('optionalPermutation: tuple, or as one object for a result keyed by name.', () => {
            const result0 = optionalPermutation(
                char('a'),
                char('b'),
                char('c'),
            )('cab');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'b', 'c'],
                index: 3,
            });
            const result1 = optionalPermutation(
                char('a'),
                char('b'),
                char('c'),
            )('ca!');
            expect(result1).toEqual({
                ok: true,
                value: ['a', null, 'c'],
                index: 2,
            });
            const result2 = optionalPermutation(char('a'), char('b'))('aa');
            expect(result2).toEqual({ ok: true, value: ['a', null], index: 1 });
            const result3 = optionalPermutation(
                optional(char('a')),
                char('b'),
            )('b');
            expect(result3).toEqual({ ok: true, value: [null, 'b'], index: 1 });
            const result4 = optionalPermutation({ a: char('a'), b: char('b') })(
                'ba',
            );
            expect(result4).toEqual({
                ok: true,
                value: { a: 'a', b: 'b' },
                index: 2,
            });
        });

        it('optionalSeparatedBy: becomes `null`; an empty slot after the last separator is dropped.', () => {
            const result0 = optionalSeparatedBy(digits, char(','))('1,2');
            expect(result0).toEqual({ ok: true, value: [1, 2], index: 3 });
            const result1 = optionalSeparatedBy(digits, char(','))('1,,2');
            expect(result1).toEqual({
                ok: true,
                value: [1, null, 2],
                index: 4,
            });
        });

        it('outer: Parse three parsers in sequence and keep the first and last results.', () => {
            const result0 = outer(char('('), string('hi'), char(')'))('(hi)');
            expect(result0).toEqual({ ok: true, value: ['(', ')'], index: 4 });
        });

        it('padded: Parse content with optional whitespace on both sides.', () => {
            const result0 = padded(string('hi'))('  hi  ');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 6 });
        });

        it('parenthesized: Parse content between `(` and `)`.', () => {
            const result0 = parenthesized(string('hi'))('(hi)');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 4 });
        });

        it('peek: Look ahead: run a parser and return its value without consuming input.', () => {
            const result0 = peek(string('hello'))('hello world');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 0 });
        });

        it('permutation: members that may be missing, use `optionalPermutation`.', () => {
            const result0 = permutation(char('a'), char('b'), char('c'))('cab');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'b', 'c'],
                index: 3,
            });
            const result1 = permutation(optional(char('a')), char('b'))('ba');
            expect(result1).toEqual({ ok: true, value: ['a', 'b'], index: 2 });
            const result2 = permutation(optional(char('a')), char('b'))('b');
            expect(result2).toEqual({ ok: true, value: [null, 'b'], index: 1 });
            const result3 = permutation({ a: char('a'), b: char('b') })('ba');
            expect(result3).toEqual({
                ok: true,
                value: { a: 'a', b: 'b' },
                index: 2,
            });
        });

        it('postfix: Apply zero or more postfix operators to an atom, such as `n!`.', () => {
            const result0 = postfix(
                digits,
                map(char('!'), () => (n) => n * 2),
            )('3!');
            expect(result0).toEqual({ ok: true, value: 6, index: 2 });
        });

        it('prefix: Apply zero or more prefix operators to an atom, such as a leading minus.', () => {
            const result0 = prefix(
                map(char('-'), () => (n) => -n),
                digits,
            )('-3');
            expect(result0).toEqual({ ok: true, value: -3, index: 2 });
        });

        it('pure: Succeed with `value` without consuming input.', () => {
            const result0 = pure(42)('abc');
            expect(result0).toEqual({ ok: true, value: 42, index: 0 });
        });

        it('quoted: Parse content between matching single or double quotes.', () => {
            const result0 = quoted(string('hello'))('"hello"');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 7 });
        });

        it('recover: Use a default value when the parser fails, consuming nothing.', () => {
            const result0 = recover(string('hello'), 'default')('world');
            expect(result0).toEqual({ ok: true, value: 'default', index: 0 });
        });

        it('refine: counts as missing; `null` is a value.', () => {
            const numbers = { one: 1, two: 2 };
            const result0 = refine(
                regex(/\w+/),
                (w) => numbers[w],
                'number word',
            )('two!');
            expect(result0).toEqual({ ok: true, value: 2, index: 3 });
            const result1 = refine(
                regex(/\w+/),
                (w) => numbers[w],
                'number word',
            )('six');
            expect(result1).toEqual({
                ok: false,
                index: 0,
                expected: ['number word'],
            });
            const result2 = refine(digits, (n) => (n > 0 ? n : undefined))('0');
            expect(result2).toEqual({
                ok: false,
                index: 0,
                expected: ['valid value'],
            });
        });

        it('right: Parse two parsers in sequence and keep the right result.', () => {
            const result0 = right(
                string('hello'),
                string('world'),
            )('helloworld');
            expect(result0).toEqual({ ok: true, value: 'world', index: 10 });
        });

        it('separatedBy: list. A trailing separator is left unconsumed.', () => {
            const result0 = separatedBy(digits, char(','))('1,2,3');
            expect(result0).toEqual({ ok: true, value: [1, 2, 3], index: 5 });
            const result1 = separatedBy(digits, char(','))('1,2,');
            expect(result1).toEqual({ ok: true, value: [1, 2], index: 3 });
        });

        it('separatedBy1: list.', () => {
            const result0 = separatedBy1(digits, char(','))('1,2,3');
            expect(result0).toEqual({ ok: true, value: [1, 2, 3], index: 5 });
        });

        it('separatedEndBy: Parse zero or more items separated by a separator, allowing a trailing one.', () => {
            const result0 = separatedEndBy(digits, char(','))('1,2,3,');
            expect(result0).toEqual({ ok: true, value: [1, 2, 3], index: 6 });
            const result1 = separatedEndBy(digits, char(','))(',');
            expect(result1).toEqual({ ok: true, value: [], index: 0 });
        });

        it('separatedEndBy1: Parse one or more items separated by a separator, allowing a trailing one.', () => {
            const result0 = separatedEndBy1(digits, char(','))('1,2,3,');
            expect(result0).toEqual({ ok: true, value: [1, 2, 3], index: 6 });
        });

        it('separatedUntil: Parse zero or more items separated by a separator, then a terminator.', () => {
            const result0 = separatedUntil(
                digits,
                char(','),
                char(';'),
            )('1,2,3;');
            expect(result0).toEqual({ ok: true, value: [1, 2, 3], index: 6 });
        });

        it('sequence: Run parsers in order and return all their results as an array.', () => {
            const result0 = sequence(char('a'), char('b'), char('c'))('abc');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'b', 'c'],
                index: 3,
            });
        });

        it('skip: return `null`.', () => {
            const result0 = skip(char('a'), 2)('aabc');
            expect(result0).toEqual({ ok: true, value: null, index: 2 });
        });

        it('skipMany: Skip zero or more occurrences of a parser and return `null`. Never fails.', () => {
            const result0 = skipMany(char('a'))('aaabc');
            expect(result0).toEqual({ ok: true, value: null, index: 3 });
        });

        it('skipMany1: Skip one or more occurrences of a parser and return `null`.', () => {
            const result0 = skipMany1(char('a'))('aaabc');
            expect(result0).toEqual({ ok: true, value: null, index: 3 });
        });

        it('spanned: an undeclared name found after parsing.', () => {
            const result0 = spanned(digits)('42');
            expect(result0).toEqual({
                ok: true,
                value: { value: 42, start: 0, end: 2 },
                index: 2,
            });
            const result1 = spanned(digits)('x = 42', 4);
            expect(result1).toEqual({
                ok: true,
                value: { value: 42, start: 4, end: 6 },
                index: 6,
            });
        });

        it('surrounded: Parse content between two delimiters, or between two of the same delimiter.', () => {
            const result0 = surrounded(
                char('['),
                string('hi'),
                char(']'),
            )('[hi]');
            expect(result0).toEqual({ ok: true, value: 'hi', index: 4 });
            const result1 = surrounded(char('a'), char('b'), char('c'))('abc');
            expect(result1).toEqual({ ok: true, value: 'b', index: 3 });
        });

        it('term: `/todo` does not match inside `/todo/x`. Unlike `word`, it takes any parser.', () => {
            const result0 = term(regex(/\w+/))('todo call');
            expect(result0).toEqual({ ok: true, value: 'todo', index: 5 });
            const result1 = term(regex(/\w+/))('todo');
            expect(result1).toEqual({ ok: true, value: 'todo', index: 4 });
            const result2 = term(regex(/\w+/))('todo/x');
            expect(result2).toEqual({
                ok: false,
                index: 4,
                expected: ['whitespace', 'end of input'],
            });
            const result3 = term(regex(/\S+/))('>fri send');
            expect(result3).toEqual({ ok: true, value: '>fri', index: 5 });
        });

        it('trace: pass `log`.', () => {
            const lines = [];
            const result0 = trace('num', digits, (line) => lines.push(line))(
                '12',
            );
            expect(result0).toEqual({ ok: true, value: 12, index: 2 });
            const result1 = lines;
            expect(result1).toEqual(['num @0 "12" → ok 12 @2']);
        });

        it('unless: input. The opposite of `guard`.', () => {
            const result0 = unless(false, string('hello'))('hello');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
            const result1 = unless(true, string('hello'))('hello');
            expect(result1).toEqual({ ok: false, index: 0, expected: [] });
        });

        it('until: it.', () => {
            const result0 = until(char('a'), char('b'))('aaab');
            expect(result0).toEqual({
                ok: true,
                value: ['a', 'a', 'a'],
                index: 3,
            });
        });

        it('validate: not hold. The failure is at the start of the value, consuming nothing.', () => {
            const result0 = validate(digit, (n) => n > 5)('7');
            expect(result0).toEqual({ ok: true, value: 7, index: 1 });
            const result1 = validate(digit, (n) => n > 5)('3');
            expect(result1).toEqual({
                ok: false,
                index: 0,
                expected: ['valid value'],
            });
        });

        it('value: Replace a parsed value with a constant.', () => {
            const result0 = value(string('true'), true)('true');
            expect(result0).toEqual({ ok: true, value: true, index: 4 });
            const result1 = value(string('null'), null)('null');
            expect(result1).toEqual({ ok: true, value: null, index: 4 });
        });

        it("when: Run `thenParser` or `elseParser`, depending on a boolean parser's result.", () => {
            const result0 = when(
                flag(char('*')),
                pure('many'),
                pure('one'),
            )('*rest');
            expect(result0).toEqual({ ok: true, value: 'many', index: 1 });
            const result1 = when(
                flag(char('*')),
                pure('many'),
                pure('one'),
            )('abc');
            expect(result1).toEqual({ ok: true, value: 'one', index: 0 });
        });
    });

    describe('core', () => {
        it('context: Create a fresh parse context. Both `run` and `parse` make one per call.', () => {
            const result0 = context();
            expect(result0).toEqual({ furthest: -1, expected: [] });
        });

        it('context: Merge two expectation lists, returning the first if it covers the second.', () => {
            const result0 = union(['digit'], ['digit']);
            expect(result0).toEqual(['digit']);
        });

        it('context: array every time.', () => {
            const ctx = context();
            record(ctx, 3, ['digit']);
            const result0 = ctx;
            expect(result0).toEqual({ furthest: 3, expected: ['digit'] });
        });

        it('error: was expected.', () => {
            const result0 = new ParseError('a=1,b=x', 6, ['digit']).line;
            expect(result0).toEqual(1);
        });

        it("failure: Phrase expectations as nouns, such as `digit` or `'{'`.", () => {
            const result0 = failure(undefined, 3, 'digit');
            expect(result0).toEqual({
                ok: false,
                index: 3,
                expected: ['digit'],
            });
        });

        it('failure: often.', () => {
            const expected = ['digit'];
            const result0 = reject(undefined, 3, expected);
            expect(result0).toEqual({
                ok: false,
                index: 3,
                expected: ['digit'],
            });
        });

        it('format: Render a parse failure as a source excerpt with a caret under the offset.', () => {
            const result0 = format('a=1,b=x', 6, ['digit']);
            expect(result0).toEqual(
                "1:7 expected digit, found 'x'\n  1 | a=1,b=x\n    |       ^",
            );
        });

        it('grammar: left-recursive rule is reported by name instead of overflowing the stack.', () => {
            type Math = {
                expr: number;
                term: number;
                value: number;
            };
            const g = grammar<Math>({
                expr: (p) =>
                    chainLeft1(
                        p.term,
                        map(char('+'), () => (l, r) => l + r),
                    ),
                term: (p) =>
                    choice(
                        p.value,
                        map(
                            sequence(char('('), p.expr, char(')')),
                            ([, v]) => v,
                        ),
                    ),
                value: () => digits,
            });
            const result0 = run(g.expr, '1+2');
            expect(result0).toEqual(3);
            const result1 = run(g.expr, '1+2+3');
            expect(result1).toEqual(6);
            const result2 = run(g.expr, '(1+2)');
            expect(result2).toEqual(3);
        });

        it('label: the inner error is more precise.', () => {
            const result0 = label(char('x'), 'letter x')('');
            expect(result0).toEqual({
                ok: false,
                index: 0,
                expected: ['letter x'],
            });
        });

        it('lazy: rules that refer to each other, use `grammar`.', () => {
            const result0 = lazy(() => char('a'))('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('locate: Convert an offset into a 1-based line and column.', () => {
            const result0 = locate('a=1\nb=x', 5);
            expect(result0).toEqual({ index: 5, line: 2, column: 2 });
        });

        it('match: Handle a result with one function for success and one for failure.', () => {
            const result0 = match(success('hello', 5), {
                success: (v) => v,
                failure: () => 'failed',
            });
            expect(result0).toEqual('hello');
        });

        it('memoize: This is packrat parsing; the cache is cleared when the input changes.', () => {
            const memoDigits = memoize(digits);
            const result0 = memoDigits('123');
            expect(result0).toEqual({ ok: true, value: 123, index: 3 });
        });

        it('parse: message.', () => {
            const result0 = parse(digits, '12x').ok;
            expect(result0).toEqual(false);
        });

        it('parser: their expectations reach the error message.', () => {
            const result0 = create((input, index = 0) =>
                success('parsed', index + 6),
            )('hello world');
            expect(result0).toEqual({ ok: true, value: 'parsed', index: 6 });
        });

        it('run: unconsumed.', () => {
            const result0 = run(string('hello'), 'hello');
            expect(result0).toEqual('hello');
        });

        it('success: Create a successful result with a value and the offset reached.', () => {
            const result0 = success('hello', 5);
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
        });
    });

    describe('primitives', () => {
        it('alphaNum: Parse a single ASCII letter or digit.', () => {
            const result0 = alphaNum('a1');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
            const result1 = alphaNum('1a');
            expect(result1).toEqual({ ok: true, value: '1', index: 1 });
        });

        it('alphaNums: Parse one or more ASCII letters or digits as a string.', () => {
            const result0 = alphaNums('placeholder');
            expect(result0).toEqual({
                ok: true,
                value: 'placeholder',
                index: 11,
            });
        });

        it('anyChar: Parse any single character.', () => {
            const result0 = anyChar('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('bool: Parse `true` or `false` and return it as a boolean.', () => {
            const result0 = bool('true');
            expect(result0).toEqual({ ok: true, value: true, index: 4 });
            const result1 = bool('false');
            expect(result1).toEqual({ ok: true, value: false, index: 5 });
            const result2 = bool('trueABC');
            expect(result2).toEqual({ ok: true, value: true, index: 4 });
        });

        it('crlf: Parse a CRLF line ending, `\\r\\n`.', () => {
            const result0 = crlf('\r\nabc');
            expect(result0).toEqual({ ok: true, value: '\r\n', index: 2 });
        });

        it('digit: Parse a single digit and return it as a number.', () => {
            const result0 = digit('5abc');
            expect(result0).toEqual({ ok: true, value: 5, index: 1 });
        });

        it('digits: Parse one or more digits and return them as a number.', () => {
            const result0 = digits('123');
            expect(result0).toEqual({ ok: true, value: 123, index: 3 });
        });

        it('eof: Parse the end of input: succeed with `null` only when nothing is left.', () => {
            const result0 = eof('');
            expect(result0).toEqual({ ok: true, value: null, index: 0 });
        });

        it('eol: Parse a line ending: `\\n`, `\\r\\n` or the end of input.', () => {
            const result0 = eol('\nabc');
            expect(result0).toEqual({ ok: true, value: '\n', index: 1 });
            const result1 = eol('');
            expect(result1).toEqual({ ok: true, value: '', index: 0 });
        });

        it('float: like `12` fails: use `number` to accept either.', () => {
            const result0 = float('1.23');
            expect(result0).toEqual({ ok: true, value: 1.23, index: 4 });
            const result1 = float('-2.5');
            expect(result1).toEqual({ ok: true, value: -2.5, index: 4 });
            const result2 = float('1.23abc');
            expect(result2).toEqual({ ok: true, value: 1.23, index: 4 });
            const result3 = float('12');
            expect(result3).toEqual({
                ok: false,
                index: 0,
                expected: ['float'],
            });
        });

        it('hexDigit: Parse a single hexadecimal digit.', () => {
            const result0 = hexDigit('fF9');
            expect(result0).toEqual({ ok: true, value: 'f', index: 1 });
        });

        it('hexDigits: Parse one or more hexadecimal digits as a string.', () => {
            const result0 = hexDigits('deadbeef');
            expect(result0).toEqual({ ok: true, value: 'deadbeef', index: 8 });
        });

        it('identifier: use `slug`.', () => {
            const result0 = identifier('variable_name');
            expect(result0).toEqual({
                ok: true,
                value: 'variable_name',
                index: 13,
            });
            const result1 = identifier('1st');
            expect(result1).toEqual({
                ok: false,
                index: 0,
                expected: ['identifier'],
            });
        });

        it('integer: Parse a signed whole number, such as `-7`.', () => {
            const result0 = integer('42');
            expect(result0).toEqual({ ok: true, value: 42, index: 2 });
            const result1 = integer('-7');
            expect(result1).toEqual({ ok: true, value: -7, index: 2 });
            const result2 = integer('123abc');
            expect(result2).toEqual({ ok: true, value: 123, index: 3 });
            const result3 = integer('x');
            expect(result3).toEqual({
                ok: false,
                index: 0,
                expected: ['integer'],
            });
        });

        it('letter: Parse a single ASCII letter.', () => {
            const result0 = letter('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
            const result1 = letter('é');
            expect(result1).toEqual({
                ok: false,
                index: 0,
                expected: ['letter'],
            });
        });

        it('letters: Parse one or more ASCII letters as a string.', () => {
            const result0 = letters('placeholder');
            expect(result0).toEqual({
                ok: true,
                value: 'placeholder',
                index: 11,
            });
        });

        it("line: empty line gives `''`.", () => {
            const result0 = line('hello\nworld');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
            const result1 = line('\nnext');
            expect(result1).toEqual({ ok: true, value: '', index: 0 });
        });

        it('lowercase: Parse a single lowercase ASCII letter.', () => {
            const result0 = lowercase('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('lowercases: Parse one or more lowercase ASCII letters as a string.', () => {
            const result0 = lowercases('placeholder');
            expect(result0).toEqual({
                ok: true,
                value: 'placeholder',
                index: 11,
            });
        });

        it('nl: Parse a single newline character, `\\n`.', () => {
            const result0 = nl('\ntext');
            expect(result0).toEqual({ ok: true, value: '\n', index: 1 });
        });

        it('number: Parse a signed whole or decimal number, such as `42` or `-2.5`.', () => {
            const result0 = number('42');
            expect(result0).toEqual({ ok: true, value: 42, index: 2 });
            const result1 = number('3.14');
            expect(result1).toEqual({ ok: true, value: 3.14, index: 4 });
            const result2 = number('-7');
            expect(result2).toEqual({ ok: true, value: -7, index: 2 });
            const result3 = number('-2.5');
            expect(result3).toEqual({ ok: true, value: -2.5, index: 4 });
        });

        it('octDigit: Parse a single octal digit.', () => {
            const result0 = octDigit('7abc');
            expect(result0).toEqual({ ok: true, value: '7', index: 1 });
        });

        it('octDigits: Parse one or more octal digits as a string.', () => {
            const result0 = octDigits('755rest');
            expect(result0).toEqual({ ok: true, value: '755', index: 3 });
        });

        it('position: give a parsed node its line and column.', () => {
            const result0 = position('abc');
            expect(result0).toEqual({ ok: true, value: 0, index: 0 });
            const result1 = right(string('ab'), position)('abc');
            expect(result1).toEqual({ ok: true, value: 2, index: 2 });
        });

        it("rest: Parse everything left in the input. Never fails: at the end it gives `''`.", () => {
            const result0 = rest('abc');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 3 });
            const result1 = rest('');
            expect(result1).toEqual({ ok: true, value: '', index: 0 });
        });

        it('slug: digit.', () => {
            const result0 = slug('my-post-42');
            expect(result0).toEqual({
                ok: true,
                value: 'my-post-42',
                index: 10,
            });
            const result1 = slug('foo- bar');
            expect(result1).toEqual({ ok: true, value: 'foo', index: 3 });
            const result2 = slug('-5');
            expect(result2).toEqual({
                ok: false,
                index: 0,
                expected: ['slug'],
            });
        });

        it('space: Parse a single space character.', () => {
            const result0 = space(' abc');
            expect(result0).toEqual({ ok: true, value: ' ', index: 1 });
        });

        it('spaces: Parse one or more spaces as a string.', () => {
            const result0 = spaces('   abc');
            expect(result0).toEqual({ ok: true, value: '   ', index: 3 });
        });

        it('tab: Parse a single tab character.', () => {
            const result0 = tab('\ttext');
            expect(result0).toEqual({ ok: true, value: '\t', index: 1 });
        });

        it('uppercase: Parse a single uppercase ASCII letter.', () => {
            const result0 = uppercase('ABC');
            expect(result0).toEqual({ ok: true, value: 'A', index: 1 });
        });

        it('uppercases: Parse one or more uppercase ASCII letters as a string.', () => {
            const result0 = uppercases('ABCdef');
            expect(result0).toEqual({ ok: true, value: 'ABC', index: 3 });
        });

        it('whitespace: Parse a single whitespace character.', () => {
            const result0 = whitespace(' abc');
            expect(result0).toEqual({ ok: true, value: ' ', index: 1 });
        });

        it('whitespaces: Parse one or more whitespace characters as a string.', () => {
            const result0 = whitespaces(' \t\nabc');
            expect(result0).toEqual({ ok: true, value: ' \t\n', index: 3 });
        });
    });

    describe('terminals', () => {
        it('abbreviation: in `term` for that.', () => {
            const result0 = abbreviation(['todo', 'til', 'done'])('do it');
            expect(result0).toEqual({ ok: true, value: 'done', index: 2 });
            const result1 = abbreviation(['todo', 'til', 'done'])('t it');
            expect(result1).toEqual({
                ok: false,
                index: 0,
                expected: ["'todo'", "'til'"],
            });
            const result2 = abbreviation(['to', 'todo'])('to');
            expect(result2).toEqual({ ok: true, value: 'to', index: 2 });
            const result3 = abbreviation(['todo'], { ignoreCase: true })('TO');
            expect(result3).toEqual({ ok: true, value: 'todo', index: 2 });
            const result4 = abbreviation(['june', 'july'], { minLength: 3 })(
                'ju',
            );
            expect(result4).toEqual({
                ok: false,
                index: 0,
                expected: ["'june'", "'july'"],
            });
        });

        it('caseless: grammar.', () => {
            const result0 = caseless('select')('SELECT *');
            expect(result0).toEqual({ ok: true, value: 'select', index: 6 });
            const result1 = caseless('select')('Select *');
            expect(result1).toEqual({ ok: true, value: 'select', index: 6 });
        });

        it('char: Parse a specific character.', () => {
            const result0 = char('A')('ABC');
            expect(result0).toEqual({ ok: true, value: 'A', index: 1 });
        });

        it('charOf: Parse any one character from a list.', () => {
            const result0 = charOf(['a', 'b', 'c'])('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('groups: `regex`.', () => {
            const result0 = groups(/(\d{4})-(\d{2})-(\d{2})/)('2026-10-02');
            expect(result0).toEqual({
                ok: true,
                value: ['2026', '10', '02'],
                index: 10,
            });
            const result1 = groups(/(\d+)([dw])?/)('3x');
            expect(result1).toEqual({ ok: true, value: ['3', null], index: 1 });
            const result2 = groups(/(\d+)/)('x');
            expect(result2).toEqual({
                ok: false,
                index: 0,
                expected: ['/(\\d+)/'],
            });
        });

        it('groups: object. A pattern without named groups gives `{}`.', () => {
            const result0 = namedGroups(/(?<count>\d+)(?<unit>[dw])/)('3d');
            expect(result0).toEqual({
                ok: true,
                value: { count: '3', unit: 'd' },
                index: 2,
            });
            const result1 = namedGroups(/(?<count>\d+)(?<unit>[dw])?/)('3');
            expect(result1).toEqual({
                ok: true,
                value: { count: '3', unit: null },
                index: 1,
            });
        });

        it('noneOf: Parse any one character not in a list, such as any character except a quote.', () => {
            const result0 = noneOf(['a', 'b', 'c'])('xyz');
            expect(result0).toEqual({ ok: true, value: 'x', index: 1 });
        });

        it('oneOf: whole instead of stopping at `=`, whatever order they are listed in.', () => {
            const result0 = oneOf(['hello', 'hell', 'help'])('helpful');
            expect(result0).toEqual({ ok: true, value: 'help', index: 4 });
            const result1 = oneOf(['=', '=='])('==');
            expect(result1).toEqual({ ok: true, value: '==', index: 2 });
            const result2 = oneOf(['+=', '+'])('+=1');
            expect(result2).toEqual({ ok: true, value: '+=', index: 2 });
        });

        it('regex: Only the first `^` is removed: write `/^(?:a|b)/`, not `/^a|^b/`.', () => {
            const result0 = regex(/^\w+/)('hello world');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
        });

        it('satisfy: Parse one character that passes a predicate.', () => {
            const result0 = satisfy((c) => c === 'a')('abc');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('string: Parse a specific string.', () => {
            const result0 = string('hello')('hello world');
            expect(result0).toEqual({ ok: true, value: 'hello', index: 5 });
        });

        it('stringOf: string.', () => {
            const result0 = stringOf('abc')('abcdef');
            expect(result0).toEqual({ ok: true, value: 'a', index: 1 });
        });

        it('take: Parse exactly `count` characters, whatever they are.', () => {
            const result0 = take(3)('abcdef');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 3 });
        });

        it('takeUntil: never follows.', () => {
            const result0 = takeUntil(':')('host: x');
            expect(result0).toEqual({ ok: true, value: 'host', index: 4 });
            const result1 = takeUntil(' in ')('a b in c');
            expect(result1).toEqual({ ok: true, value: 'a b', index: 3 });
            const result2 = takeUntil(':')('host');
            expect(result2).toEqual({
                ok: false,
                index: 0,
                expected: ["text followed by ':'"],
            });
        });

        it('takeWhile: Parse characters while a predicate holds. Never fails, and may match nothing.', () => {
            const result0 = takeWhile((c) => c !== 'x')('abcx');
            expect(result0).toEqual({ ok: true, value: 'abc', index: 3 });
            const result1 = takeWhile((c) => c !== 'x')('xyz');
            expect(result1).toEqual({ ok: true, value: '', index: 0 });
        });

        it('token: it also matches `let` at the start of `let1`.', () => {
            const result0 = token('let')('let x');
            expect(result0).toEqual({ ok: true, value: 'let', index: 4 });
            const result1 = token('let')('let1');
            expect(result1).toEqual({ ok: true, value: 'let', index: 3 });
            const result2 = token('let')('let  x');
            expect(result2).toEqual({ ok: true, value: 'let', index: 5 });
        });

        it('word: follows. So `let` matches in `let x` but not in `let1`.', () => {
            const result0 = word('let')('let x');
            expect(result0).toEqual({ ok: true, value: 'let', index: 4 });
            const result1 = word('let')('let1');
            expect(result1).toEqual({
                ok: false,
                index: 3,
                expected: ['end of word'],
            });
            const result2 = word('if')('if (x)');
            expect(result2).toEqual({ ok: true, value: 'if', index: 3 });
        });
    });

    describe('utils', () => {
        it('filter: values.', () => {
            const result0 = filter([1, 2, 3])([1, 2, 3, 4, 5]);
            expect(result0).toEqual([4, 5]);
            const result1 = filter([1, 2], true)([1, false, 3]);
            expect(result1).toEqual([3]);
        });

        it('flatten: Flatten nested arrays by `depth` levels, one by default.', () => {
            const result0 = flatten()([1, [2, [3]]]);
            expect(result0).toEqual([1, 2, [3]]);
            const result1 = flatten(2)([1, [2, [3]]]);
            expect(result1).toEqual([1, 2, 3]);
        });

        it("join: Join an array's elements into a string.", () => {
            const result0 = join()([1, 2, 3]);
            expect(result0).toEqual('123');
            const result1 = join('-')([1, 2, 3]);
            expect(result1).toEqual('1-2-3');
        });

        it('pick: Pick elements from an array by index.', () => {
            const result0 = pick(0, 2)(['a', 'b', 'c']);
            expect(result0).toEqual(['a', 'c']);
            const result1 = pick(2, 4)(['a', 'b', 'c', 'd', 'e']);
            expect(result1).toEqual(['c', 'e']);
        });

        it('pipe: Apply several functions in a row, each to the result of the one before.', () => {
            const result0 = pipe(lexeme)(letters)('xyz   abc');
            expect(result0).toEqual({ ok: true, value: 'xyz', index: 6 });
        });

        it('pop: Get the last element of an array.', () => {
            const result0 = pop()([1, 2, 3]);
            expect(result0).toEqual(3);
        });

        it('shift: Get the first element of an array.', () => {
            const result0 = shift()([1, 2, 3]);
            expect(result0).toEqual(1);
        });

        it('spread: Collect spread arguments into an array.', () => {
            const result0 = spread()(1, 2, 3);
            expect(result0).toEqual([1, 2, 3]);
        });
    });
});
