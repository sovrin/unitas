import { classHighlighter, highlightCode } from '@lezer/highlight';
import { parser as javascript } from '@lezer/javascript';

import { exportNames } from './catalog';
import { leafNames } from './evaluate';

// Signatures are TypeScript; the TS dialect reads plain JavaScript too.
const parser = javascript.configure({ dialect: 'ts' });

export type Token = { text: string; className: string };

/** How many parse-map colours there are; `--hue-0` to `--hue-5` in main.css. */
export const HUES = 6;

/**
 * Colours the terminals and primitives in the order the code first names
 * them, so the same name has the same colour in the code and the input.
 */
export const leafHues = (code: string) => {
    const hues = new Map<string, number>();
    for (const [name] of code.matchAll(/[A-Za-z_$][\w$]*/g)) {
        if (leafNames.has(name) && !hues.has(name)) {
            hues.set(name, hues.size % HUES);
        }
    }
    return hues;
};

type Raw = [text: string, className: string];

const tokenize = (code: string) => {
    const raw: Raw[] = [];
    highlightCode(
        code,
        parser.parse(code),
        classHighlighter,
        (text, className) => raw.push([text, className]),
        () => raw.push(['\n', '']),
    );
    return raw;
};

const definedIn = (raw: Raw[]) =>
    new Set(
        raw
            .filter(([, className]) => className.includes('tok-definition'))
            .map(([text]) => text),
    );

/** Names the code binds itself, like `value` in `([key, value]) =>`: not exports there. */
export const localNames = (code: string) => definedIn(tokenize(code));

/** JavaScript tokens with `tok-*` classes; unitas exports get a class of their own. */
export const highlight = (
    code: string,
    hues: Map<string, number> = leafHues(code),
): Token[] => {
    const raw = tokenize(code);
    const locals = definedIn(raw);

    return raw.map(([text, className]) => {
        const hue = hues.get(text);
        const exported =
            className === 'tok-variableName' &&
            exportNames.has(text) &&
            !locals.has(text);
        if (!exported) return { text, className };
        return {
            text,
            className: hue === undefined ? 'tok-export' : `tok-leaf hue-${hue}`,
        };
    });
};
