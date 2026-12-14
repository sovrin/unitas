declare module '#mcp-tools' {
    type Schema = {
        type: 'object';
        properties: Record<
            string,
            { type: string; description?: string; enum?: string[] }
        >;
        required?: string[];
    };

    export type Tool = {
        name: string;
        description: string;
        inputSchema: Schema;
    };

    export type CatalogTool = Tool & {
        handler: (input: Record<string, unknown>) => string;
    };

    export const createTools: (catalog: object) => CatalogTool[];
    export const createSearch: <T extends { name: string }>(catalog: {
        exports: T[];
        intents: object[];
    }) => (problem: string, limit?: number) => T[];
    export const RUN_TOOL: Tool;
    export const instructions: (catalog: object) => string;
}
