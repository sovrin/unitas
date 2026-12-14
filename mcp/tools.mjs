/**
 * The catalog-backed tools of the unitas MCP server, free of Node APIs so a
 * browser can serve them too. `run` needs a JavaScript sandbox, which each
 * host provides itself; only its description and schema live here.
 */
const STOPWORDS = new Set(
    'a an and any are as at be by can do does for from how i in is it my need of on or some that the this to want with'.split(
        ' ',
    ),
);

// shortcut: a 5-letter prefix stands in for stemming ("separator" ≈ "separated"); swap for a real stemmer if rankings get noisy.
const stems = (text) =>
    new Set(
        (text.toLowerCase().match(/[a-z0-9]+/g) || [])
            .filter((word) => !STOPWORDS.has(word))
            .map((word) => word.slice(0, 5)),
    );

const summary = (description) =>
    description.split(/(?<=\.)\s+(?=[A-Z])/)[0] || description;

const importLine = ({ name, entry }) => `import { ${name} } from '${entry}';`;

// Names agents bring from other parser libraries; a wrong guess should still land on the right page.
const ALIASES = {
    // Parsec and Megaparsec
    sepby: 'separatedBy',
    sepby1: 'separatedBy1',
    sependby: 'separatedEndBy',
    sependby1: 'separatedEndBy1',
    between: 'surrounded',
    chainl: 'chainLeft',
    chainl1: 'chainLeft1',
    chainr: 'chainRight',
    chainr1: 'chainRight1',
    option: 'optional',
    optionmaybe: 'optional',
    lookahead: 'peek',
    notfollowedby: 'not',
    count: 'exactly',
    "count'": 'manyBetween',
    some: 'many1',
    skipsome: 'skipMany1',
    sometill: 'manyTill',
    symbol: 'token',
    "string'": 'caseless',
    hidden: 'label',
    dbg: 'trace',
    getposition: 'position',
    getoffset: 'position',
    anysingle: 'anyChar',
    takewhilep: 'takeWhile',
    takewhile1p: 'takeWhile',
    withrecovery: 'recover',
    makeexprparser: 'operators',
    buildexpressionparser: 'operators',
    try: 'choice',
    // Parsimmon
    alt: 'choice',
    seq: 'sequence',
    seqobj: 'node',
    regexp: 'regex',
    optwhitespace: 'whitespaces',
    index: 'position',
    mark: 'spanned',
    of: 'pure',
    any: 'anyChar',
    all: 'rest',
    times: 'exactly',
    atleast: 'manyAtLeast',
    atmost: 'manyAtMost',
    wrap: 'surrounded',
    trim: 'padded',
    desc: 'label',
    tie: 'concat',
    result: 'value',
    fallback: 'recover',
    fail: 'failure',
    // arcsecond
    sequenceof: 'sequence',
    possibly: 'optional',
    str: 'string',
    anyofstring: 'charOf',
    endofinput: 'eof',
    optionalwhitespace: 'whitespaces',
    recursiveparser: 'lazy',
    takeleft: 'left',
    takeright: 'right',
    succeedwith: 'pure',
    // general
    or: 'choice',
    fmap: 'map',
    then: 'right',
    skipleft: 'right',
    skipright: 'left',
    flatmap: 'bind',
    chain: 'bind',
    return: 'pure',
    succeed: 'pure',
};

// Foreign names whose unitas counterpart works differently, said up front.
const NOTES = {
    try: 'unitas needs no `try`: every alternative starts from the same offset, so backtracking is free.',
    optwhitespace:
        '`whitespaces` needs at least one; wrap it in `optional` for zero or more.',
    optionalwhitespace:
        '`whitespaces` needs at least one; wrap it in `optional` for zero or more.',
};

/** Ranks exports by how well their name, cheat-sheet rows and description match a problem. */
export const createSearch = (catalog) => {
    const intentsOf = (name) =>
        catalog.intents.filter(({ names }) => names.includes(name));

    const index = catalog.exports.map((item) => ({
        item,
        // `manyBetween` should match "between": split camelCase into words.
        name: stems(item.name.replace(/([a-z])([A-Z0-9])/g, '$1 $2')),
        intents: stems(
            intentsOf(item.name)
                .map(({ group, intent }) => `${group} ${intent}`)
                .join(' '),
        ),
        description: stems(item.description),
    }));

    // Rarer words say more: "separator" should outweigh "parse", which every description uses.
    const idf = (stem) => {
        const hits = index.filter(
            (doc) =>
                doc.name.has(stem) ||
                doc.intents.has(stem) ||
                doc.description.has(stem),
        ).length;

        return hits === 0 ? 0 : Math.log((index.length + 1) / hits);
    };

    return (problem, limit = 8) => {
        const query = [...stems(problem)].map((stem) => [stem, idf(stem)]);
        return index
            .map((doc) => ({
                item: doc.item,
                score: query.reduce(
                    (sum, [stem, weight]) =>
                        sum +
                        weight *
                            ((doc.name.has(stem) ? 4 : 0) +
                                (doc.intents.has(stem) ? 3 : 0) +
                                (doc.description.has(stem) ? 1 : 0)),
                    0,
                ),
            }))
            .filter(({ score }) => score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map(({ item }) => item);
    };
};

/** find, describe and list over a catalog; `sources` is optional. */
export const createTools = (catalog) => {
    const byName = new Map(
        catalog.exports.map((item) => [item.name.toLowerCase(), item]),
    );

    const intentsOf = (name) =>
        catalog.intents.filter(({ names }) => names.includes(name));

    const search = createSearch(catalog);

    const find = ({ problem, limit = 8 }) => {
        const ranked = search(problem, limit);

        if (ranked.length === 0) {
            return `Nothing matched "${problem}". Try other words, or call list to browse by module.`;
        }

        return [
            `Best matches for "${problem}" — call describe on one for its source and alternatives:`,
            ...ranked.map((item) =>
                [
                    `\n## ${item.name} (${item.entry})`,
                    summary(item.description),
                    ...intentsOf(item.name).map(
                        ({ group, intent }) =>
                            `- use it to: ${intent} (${group})`,
                    ),
                    '```ts',
                    item.example,
                    '```',
                ].join('\n'),
            ),
        ].join('\n');
    };

    const describe = ({ name }) => {
        const alias = ALIASES[name.toLowerCase()];
        const item =
            byName.get(name.toLowerCase()) ?? byName.get(alias?.toLowerCase());
        if (!item) {
            const near = catalog.exports
                .map((other) => other.name)
                .filter((other) =>
                    other
                        .toLowerCase()
                        .includes(name.toLowerCase().slice(0, 4)),
                );

            throw new Error(
                `No export named "${name}".${near.length ? ` Did you mean: ${near.join(', ')}?` : ' Call find or list to look it up.'}`,
            );
        }

        const intents = intentsOf(item.name);
        const related = [
            ...new Set(intents.flatMap(({ names }) => names)),
        ].filter((other) => other !== item.name);

        return [
            `# ${item.name}`,
            ...(item.name.toLowerCase() === name.toLowerCase()
                ? []
                : [
                      `(unitas's name for "${name}")`,
                      ...(NOTES[name.toLowerCase()]
                          ? [NOTES[name.toLowerCase()]]
                          : []),
                  ]),
            importLine(item),
            '',
            '```ts',
            item.signature,
            '```',
            '',
            item.description,
            '',
            '```ts',
            item.example,
            '```',
            ...(intents.length
                ? [
                      '',
                      'Cheat-sheet rows it appears in:',
                      ...intents.map(
                          ({ group, intent, names }) =>
                              `- ${group}: ${intent} → ${names.join(', ')}`,
                      ),
                  ]
                : []),
            ...(related.length
                ? ['', `Alternatives to compare: ${related.join(', ')}`]
                : []),
            '',
            ...(catalog.sources?.[item.file]
                ? [
                      `Source (${item.file}):`,
                      '```ts',
                      catalog.sources[item.file].trim(),
                      '```',
                  ]
                : [`Source: ${item.file} in the unitas repository.`]),
        ].join('\n');
    };

    const list = ({ module } = {}) => {
        if (!module) {
            return catalog.modules
                .map(
                    ({ key, entry, tagline }) =>
                        `- ${key} (\`${entry}\`): ${tagline} ${catalog.exports.filter((item) => item.module === key).length} exports.`,
                )
                .join('\n');
        }

        const found = catalog.modules.find(({ key }) => key === module);
        if (!found) {
            throw new Error(
                `Unknown module "${module}". One of: ${catalog.modules.map(({ key }) => key).join(', ')}.`,
            );
        }

        return [
            `# ${found.title} — \`${found.entry}\``,
            found.intro,
            '',
            ...catalog.exports
                .filter((item) => item.module === module)
                .map((item) => `- ${item.name}: ${summary(item.description)}`),
        ].join('\n');
    };

    return [
        {
            name: 'find',
            description:
                'Suggest unitas exports for a parsing problem described in plain words, e.g. "comma separated list of numbers" or "skip whitespace around a token". Returns ranked candidates with their import path, intent and an example.',
            inputSchema: {
                type: 'object',
                properties: {
                    problem: {
                        type: 'string',
                        description: 'What you want to parse or do.',
                    },
                    limit: {
                        type: 'number',
                        description: 'How many candidates, default 8.',
                    },
                },
                required: ['problem'],
            },
            handler: find,
        },
        {
            name: 'describe',
            description:
                'Full reference for one export: import line, description, example, the alternatives it is grouped with, and its TypeScript source (for exact signature and edge-case behaviour).',
            inputSchema: {
                type: 'object',
                properties: {
                    name: {
                        type: 'string',
                        description: 'Export name, e.g. many1.',
                    },
                },
                required: ['name'],
            },
            handler: describe,
        },
        {
            name: 'list',
            description:
                'Without arguments: the five entry points. With a module (core, terminals, primitives, combinators, utils): every export in it with a one-line summary.',
            inputSchema: {
                type: 'object',
                properties: {
                    module: {
                        type: 'string',
                        enum: catalog.modules.map(({ key }) => key),
                    },
                },
            },
            handler: list,
        },
    ];
};

export const RUN_TOOL = {
    name: 'run',
    description:
        'Try a parser on an input before using it. `code` is JavaScript (not TypeScript) whose last expression is a parser; every unitas export is in scope without imports, e.g. `separatedBy(digits, char(","))`. Runs it over the whole input like `parse` and returns the value or the formatted error. Wrap any sub-parser in `trace(\'name\', p)` to see each attempt it made.',
    inputSchema: {
        type: 'object',
        properties: {
            code: { type: 'string' },
            input: { type: 'string' },
        },
        required: ['code', 'input'],
    },
};

export const instructions = (
    catalog,
) => `unitas is a TypeScript parser combinator library with five entry points: ${catalog.modules.map(({ entry }) => entry).join(', ')}.
Workflow: call find with the problem in plain words, describe the candidates to compare them, then run the composed parser on sample input before writing it into code.

${catalog.concepts}`;
