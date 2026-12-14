type ModelContext = {
    registerTool: (tool: {
        name: string;
        description: string;
        inputSchema: object;
        annotations?: { readOnlyHint?: boolean };
        execute: (input: Record<string, unknown>) => Promise<string>;
    }) => unknown;
};

/** Offers the MCP tools to a browser agent through WebMCP, where supported. */
export default defineNuxtPlugin(() => {
    const context = (document as { modelContext?: ModelContext }).modelContext;
    const webmcp = useState('webmcp', () => false);
    if (!context?.registerTool) return;

    for (const { handler, ...tool } of mcpTools) {
        context.registerTool({
            ...tool,
            annotations: { readOnlyHint: true },
            execute: async (input) => handler(input),
        });
    }
    webmcp.value = true;
});
