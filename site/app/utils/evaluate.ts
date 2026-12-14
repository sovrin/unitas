import type { Parser } from 'unitas';

import * as core from 'unitas';
import * as combinators from 'unitas/combinators';
import * as primitives from 'unitas/primitives';
import * as terminals from 'unitas/terminals';
import * as utils from 'unitas/utils';

import { explainError } from './codeErrors';

/** A stretch of input that one terminal or primitive consumed. */
export type Span = { name: string; start: number; end: number };

export type Outcome = {
    kind: 'value' | 'failure' | 'error';
    text: string;
    trace: string[];
    input: string;
    spans: Span[];
    /** Where a failed parse stopped. */
    at?: number;
};

const TRACE_LIMIT = 200;

let spans: Span[] | undefined;

/**
 * Parsing only moves forward, so a match that starts before an earlier
 * match ends means the parser backtracked: drop what it abandoned.
 */
const record = (span: Span) => {
    if (!spans) return;
    spans = spans.filter(({ end }) => end <= span.start);
    spans.push(span);
};

// shortcut: only terminals and primitives used by name are mapped, not their insides; enough to colour the input.
const leaf =
    (name: string, parser: Parser<unknown>): Parser<unknown> =>
    (input, index = 0, ctx) => {
        const result = parser(input, index, ctx);
        if (result.ok && result.index > index) {
            record({ name, start: index, end: result.index });
        }
        return result;
    };

const mapLeaves = (module: Record<string, unknown>, factories: boolean) =>
    Object.fromEntries(
        Object.entries(module).map(([name, value]) => {
            if (typeof value !== 'function') return [name, value];
            return [
                name,
                factories
                    ? (...args: unknown[]) =>
                          leaf(
                              name,
                              (value as (...a: unknown[]) => Parser<unknown>)(
                                  ...args,
                              ),
                          )
                    : leaf(name, value as Parser<unknown>),
            ];
        }),
    );

/** Names of the exports that read input themselves; the parse map colours these. */
export const leafNames = new Set([
    ...Object.keys(terminals),
    ...Object.keys(primitives),
]);

const scope: Record<string, unknown> = {
    ...core,
    ...mapLeaves(terminals, true),
    ...mapLeaves(primitives, false),
    ...combinators,
    ...utils,
};
const names = Object.keys(scope);
const parserValues = new Set(Object.keys(primitives));

const show = (value: unknown) =>
    JSON.stringify(
        value,
        (_key, item) =>
            typeof item === 'function'
                ? `[Function ${item.name || 'anonymous'}]`
                : item,
        2,
    ) ?? String(value);

/**
 * Runs code with every unitas export in scope. Like the MCP server's run
 * tool, the value of the last expression is the parser applied to `input`.
 */
export const evaluate = (code: string, input: string): Outcome => {
    const trace: string[] = [];
    const log = (line: string) => {
        if (trace.length < TRACE_LIMIT) trace.push(line);
    };
    const values = names.map((name) =>
        name === 'trace'
            ? (label: string, parser: Parser<unknown>) =>
                  combinators.trace(label, parser, log)
            : scope[name],
    );
    const done = (outcome: Omit<Outcome, 'trace' | 'input' | 'spans'>) => {
        const mapped = spans ?? [];
        spans = undefined;
        return { ...outcome, trace, input, spans: mapped };
    };

    try {
        // A direct eval returns the value of the last expression statement.
        const parser = new Function(...names, '$code', 'return eval($code)')(
            ...values,
            code,
        );
        if (typeof parser !== 'function') {
            return done({
                kind: 'error',
                text: `The code must end with a parser, got ${show(parser)}.`,
            });
        }

        spans = [];
        const result = core.parse(parser as Parser<unknown>, input);

        return result.ok
            ? done({ kind: 'value', text: show(result.value) })
            : done({ kind: 'failure', text: result.message, at: result.index });
    } catch (error) {
        return done({
            kind: 'error',
            text: explainError(error, code, names, parserValues),
        });
    }
};
