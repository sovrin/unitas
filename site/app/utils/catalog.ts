import {
    exports as catalogItems,
    intents as catalogRows,
    modules as catalogGroups,
} from '#catalog';

import type { Example } from './examples';

export type CatalogExport = {
    name: string;
    module: string;
    entry: string;
    description: string;
    example: string;
    signature: string;
};

export type CatalogIntent = {
    group: string;
    intent: string;
    names: string[];
};

export type CatalogModule = {
    key: string;
    title: string;
    entry: string;
    tagline: string;
};

// Named imports keep the catalog's `sources` out of the client bundle.
export const catalogExports: CatalogExport[] = catalogItems;
export const exportNames = new Set(catalogExports.map(({ name }) => name));
export const catalogIntents: CatalogIntent[] = catalogRows;
export const catalogModules: CatalogModule[] = catalogGroups;

const escape = (text: string) =>
    text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** Escapes the text, then turns `code` spans into <code>. Safe for v-html. */
export const renderInline = (text: string) =>
    escape(text).replace(/`([^`]+)`/g, '<code>$1</code>');

/**
 * An export's first example as playground code and input, when that line is
 * a plain `parser('input') // result` call. Others have no playground form.
 */
export const playgroundExample = (item: CatalogExport): Example | undefined => {
    const line = item.example.trim().split('\n')[0] ?? '';
    const match = /^(.+)\('([^'\\]*)'\)\s*\/\//.exec(line);
    if (!match) return undefined;
    return {
        title: item.name,
        description: item.description.split('\n')[0] ?? '',
        code: match[1]!,
        input: match[2]!,
    };
};
