#!/usr/bin/env node
/**
 * MCP server that helps an agent pick the right unitas export for a problem.
 *
 * Speaks MCP's stdio transport (newline-delimited JSON-RPC) by hand rather
 * than through the SDK, so the package keeps its zero-dependency promise.
 * Everything it knows comes from `catalog.json`, which `npm run
 * generate:readme` writes from the same JSDoc and cheat sheet as the docs.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { inspect } from 'node:util';
import vm from 'node:vm';

import { createTools, instructions, RUN_TOOL } from './tools.mjs';

const read = (file) =>
    JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf-8'));

const catalog = read('./catalog.json');
const { version } = read('../package.json');

// Loaded on first use: needs the built `dist/`, which `find`/`describe`/`list` do not.
let scope;
const loadScope = async () =>
    (scope ??= Object.assign(
        {},
        ...(await Promise.all(
            catalog.modules.map(({ entry }) => import(entry)),
        )),
    ));

// shortcut: node:vm is not a security boundary — the code runs with this process's rights. Fine for a local server your own agent drives; use a permission-restricted worker before exposing it remotely.
const TRACE_LIMIT = 200;

const evaluate = async ({ code, input }) => {
    const library = await loadScope();
    const lines = [];
    // `trace` reports back to the agent instead of to this process's stderr.
    const log = (line) => {
        if (lines.length < TRACE_LIMIT) lines.push(line);
    };
    const context = vm.createContext({
        ...library,
        trace: (name, parser) => library.trace(name, parser, log),
    });
    const options = { timeout: 2000 };
    const withTrace = (text) =>
        lines.length === 0
            ? text
            : `${text}\n\ntrace${lines.length === TRACE_LIMIT ? ` (first ${TRACE_LIMIT} lines)` : ''}:\n${lines.join('\n')}`;

    try {
        context.$parser = vm.runInContext(code, context, options);
        context.$input = input;
        if (typeof context.$parser !== 'function') {
            throw new Error(
                `The code must evaluate to a parser, got ${inspect(context.$parser)}.`,
            );
        }

        const result = vm.runInContext(
            'parse($parser, $input)',
            context,
            options,
        );

        return withTrace(
            result.ok
                ? `ok — value:\n${inspect(result.value, { depth: 8 })}`
                : `failed at offset ${result.index}:\n${result.message}`,
        );
    } catch (error) {
        throw new Error(withTrace(String(error?.message ?? error)), {
            cause: error,
        });
    }
};

const TOOLS = [...createTools(catalog), { ...RUN_TOOL, handler: evaluate }];

const INSTRUCTIONS = instructions(catalog);

const handle = async ({ method, params }) => {
    switch (method) {
        case 'initialize':
            return {
                protocolVersion: params?.protocolVersion ?? '2025-06-18',
                capabilities: { tools: {} },
                serverInfo: { name: 'unitas', version },
                instructions: INSTRUCTIONS,
            };
        case 'ping':
            return {};
        case 'tools/list':
            return {
                tools: TOOLS.map(({ name, description, inputSchema }) => ({
                    name,
                    description,
                    inputSchema,
                })),
            };
        case 'tools/call': {
            const tool = TOOLS.find(({ name }) => name === params?.name);
            if (!tool) {
                throw Object.assign(new Error(`Unknown tool ${params?.name}`), {
                    code: -32602,
                });
            }
            try {
                const text = await tool.handler(params.arguments ?? {});

                return { content: [{ type: 'text', text }] };
            } catch (error) {
                // Tool failures go back to the model as content so it can correct itself.
                return {
                    content: [
                        { type: 'text', text: String(error?.message ?? error) },
                    ],
                    isError: true,
                };
            }
        }
        default:
            throw Object.assign(new Error(`Method not found: ${method}`), {
                code: -32601,
            });
    }
};

const send = (message) =>
    process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);

createInterface({ input: process.stdin }).on('line', async (line) => {
    if (!line.trim()) return;

    let message;
    try {
        message = JSON.parse(line);
    } catch {
        send({ id: null, error: { code: -32700, message: 'Parse error' } });
        return;
    }

    // Notifications carry no id and get no reply.
    if (message.id === undefined) return;

    try {
        send({ id: message.id, result: await handle(message) });
    } catch (error) {
        send({
            id: message.id,
            error: { code: error.code ?? -32603, message: error.message },
        });
    }
});
