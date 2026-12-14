import type { Tool } from '#mcp-tools';

import { concepts, exports, intents, modules } from '#catalog';
import { createTools, instructions, RUN_TOOL } from '#mcp-tools';

export type McpTool = Tool & {
    handler: (input: Record<string, unknown>) => string | Promise<string>;
};

// No `sources`: describe points at the repository instead of shipping them.
const catalog = { concepts, exports, intents, modules };

const runInAgentWorker = createRunner();

/** The MCP server's run tool, on a worker instead of node:vm. */
const run = async (input: Record<string, unknown>) => {
    const outcome = await runInAgentWorker(
        String(input.code ?? ''),
        String(input.input ?? ''),
    );
    if (!outcome) throw new Error('Replaced by a newer run.');

    const trace = outcome.trace.length
        ? `\n\ntrace:\n${outcome.trace.join('\n')}`
        : '';
    if (outcome.kind === 'error') throw new Error(outcome.text + trace);

    return `${outcome.kind === 'value' ? 'ok, value' : 'failed'}:\n${outcome.text}${trace}`;
};

export const mcpTools: McpTool[] = [
    ...createTools(catalog),
    { ...RUN_TOOL, handler: run },
];

export const mcpInstructions = instructions(catalog);
