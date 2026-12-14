import { parser as javascript } from '@lezer/javascript';

const editDistance = (a: string, b: string) => {
    let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(
                previous[j]! + 1,
                row[j - 1]! + 1,
                previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
        previous = row;
    }
    return previous[b.length]!;
};

const lineColumn = (code: string, offset: number) => {
    const before = code.slice(0, offset).split('\n');
    return `${before.length}:${before.at(-1)!.length + 1}`;
};

/** Where a runtime error happened: the innermost frame of the evaluated code. */
const runtimeAt = (error: Error) => {
    for (const frame of (error.stack ?? '').split('\n')) {
        // The user's code runs in an eval inside a Function: two "eval at" in its frame.
        if ((frame.match(/eval at/g) ?? []).length < 2) continue;
        const match = /<anonymous>:(\d+):(\d+)\)?\s*$/.exec(frame);
        if (match) return `${match[1]}:${match[2]}`;
    }
    return undefined;
};

/** Where a syntax error is: the first error node in the JavaScript parse. */
const syntaxAt = (code: string) => {
    let at: number | undefined;
    javascript.parse(code).iterate({
        enter: (node) => {
            if (at === undefined && node.type.isError) at = node.from;
            return at === undefined;
        },
    });
    return at === undefined ? undefined : lineColumn(code, at);
};

/**
 * A code error as the library reports a parse error: where, then why, then
 * what probably fixes it.
 */
export const explainError = (
    error: unknown,
    code: string,
    names: readonly string[],
    parserValues: ReadonlySet<string>,
) => {
    if (!(error instanceof Error)) return String(error);
    const at = error instanceof SyntaxError ? syntaxAt(code) : runtimeAt(error);
    const lines = [at ? `${at} ${error.message}` : error.message];

    const missing = /^(\w+) is not defined$/.exec(error.message)?.[1];
    if (missing) {
        const nearest = names
            .map((name) => ({ name, distance: editDistance(missing, name) }))
            .filter(({ distance }) => distance <= 2)
            .sort((a, b) => a.distance - b.distance)[0];
        if (nearest) lines.push(`Did you mean \`${nearest.name}\`?`);
    }

    // `digits()` calls a ready-made parser with no input.
    const called = [...code.matchAll(/\b(\w+)\(\s*\)/g)]
        .map((match) => match[1]!)
        .find((name) => parserValues.has(name));
    if (called) {
        lines.push(`\`${called}\` is already a parser: use it without \`()\`.`);
    }

    return lines.join('\n');
};
