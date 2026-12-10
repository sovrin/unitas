import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const server = new URL('../mcp/server.mjs', import.meta.url);
const catalog = JSON.parse(
    readFileSync(new URL('../mcp/catalog.json', import.meta.url), 'utf-8'),
);

/** Sends every request over stdio in one go and returns the replies by id. */
const ask = (...requests: object[]) => {
    const { stdout } = spawnSync(process.execPath, [server.pathname], {
        input: requests
            .map((request, id) =>
                JSON.stringify({ jsonrpc: '2.0', id, ...request }),
            )
            .join('\n'),
        encoding: 'utf-8',
    });
    const replies = stdout
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));

    return replies.sort((a, b) => a.id - b.id);
};

const call = (name: string, args: object) =>
    ask({ method: 'tools/call', params: { name, arguments: args } })[0].result;

describe('mcp server', () => {
    it('answers the handshake and lists its tools', () => {
        const [init, list] = ask(
            { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
            { method: 'tools/list' },
        );

        expect(init.result.serverInfo.name).toBe('unitas');
        expect(list.result.tools.map(({ name }: any) => name)).toEqual([
            'find',
            'describe',
            'list',
            'run',
        ]);
    });

    it('ranks the intended combinator first', () => {
        const text = call('find', { problem: 'comma separated list' })
            .content[0].text;

        expect(text.indexOf('## separatedBy ')).toBeGreaterThan(-1);
        expect(text.indexOf('## separatedBy ')).toBe(text.indexOf('## '));
    });

    it('resolves Parsec names to unitas exports', () => {
        expect(call('describe', { name: 'sepBy' }).content[0].text).toMatch(
            /^# separatedBy\n/,
        );
    });

    it('shows the type signature', () => {
        expect(
            call('describe', { name: 'separatedBy' }).content[0].text,
        ).toContain(
            'separatedBy<T>(parser: Parser<T>, separator: Parser): Parser<T[]>',
        );
    });

    it('gives every export a signature without local paths', () => {
        const signatures = catalog.exports.map(
            ({ signature }: any) => signature,
        );

        expect(signatures.every(Boolean)).toBe(true);
        expect(signatures.join('\n')).not.toContain('import(');
    });

    it('only points at exports that exist', () => {
        const known = new Set(catalog.exports.map(({ name }: any) => name));
        const unknown = catalog.intents
            .flatMap(({ names }: any) => names)
            .filter((name: string) => !known.has(name));

        expect(unknown).toEqual([]);
    });

    it('runs a parser and reports where it failed', () => {
        const code = "separatedBy(digits, char(','))";

        expect(call('run', { code, input: '1,2' }).content[0].text).toContain(
            '[ 1, 2 ]',
        );
        expect(call('run', { code, input: '1,x' }).content[0].text).toContain(
            "expected digit, found 'x'",
        );
    });

    it('returns what trace logged', () => {
        const text = call('run', {
            code: "separatedBy(trace('item', digits), char(','))",
            input: '1,x',
        }).content[0].text;

        expect(text).toContain('item @0 "1,x" → ok 1 @1');
        expect(text).toContain('item @2 "x" → failed @2, expected digit');
    });
});
