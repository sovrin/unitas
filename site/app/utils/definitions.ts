import type { CatalogExport } from './catalog';

const indentOf = (line: string) => line.length - line.trimStart().length;
const MAX_LINES = 8;

/**
 * The names a piece of code defines itself, with the source that defines each:
 * `const name = …` and grammar rules (`name: (p) =>`). A definition runs over
 * the lines indented deeper than its first, plus one closing bracket line.
 */
export const definitions = (code: string) => {
    const lines = code.split('\n');
    const found = new Map<string, string>();

    lines.forEach((line, start) => {
        const match =
            /^(\s*)const (\w+) =/.exec(line) ??
            /^(\s*)(\w+): \([^)]*\) =>/.exec(line);
        if (!match) return;
        const indent = match[1]!.length;
        let end = start + 1;
        while (
            end < lines.length &&
            lines[end]!.trim() &&
            indentOf(lines[end]!) > indent
        )
            end++;
        if (
            end < lines.length &&
            indentOf(lines[end]!) === indent &&
            /^[)\]}]/.test(lines[end]!.trim())
        )
            end++;

        const body = lines.slice(start, end).map((text) => text.slice(indent));
        const shown =
            body.length > MAX_LINES ? [...body.slice(0, MAX_LINES), '…'] : body;
        found.set(match[2]!, shown.join('\n'));
    });

    return found;
};

/** The export a definition is built with: the first export it calls. */
export const builtWith = (definition: string) => {
    for (const [, name] of definition.matchAll(/([A-Za-z_$][\w$]*)\(/g)) {
        const item = catalogExports.find((entry) => entry.name === name);
        if (item) return item;
    }
    return undefined;
};

/** First paragraph of an export's description. */
export const summaryOf = (item: CatalogExport) =>
    item.description.split('\n\n')[0] ?? '';
