import { definitionKey } from './definitionKey';
import types from './example-types.json';

export type InferredType = { type: string; from: 'compiler' | 'sample' };

const table = types as Record<string, InferredType>;

/**
 * The type of a name an example defines, worked out at build time (npm run types).
 * shortcut: only definitions as shipped have types; one edited in the playground
 * shows its source alone, until the worker reports types from its own run.
 */
export const typeOf = (program: string, name: string) => {
    const definition = definitions(program).get(name);
    return definition ? table[definitionKey(name, definition)] : undefined;
};
