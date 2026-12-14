export type Example = {
    title: string;
    description?: string;
    code: string;
    input: string;
};

/** The hero's demo: small enough to read at a glance. */
export const config: Example = {
    title: 'Settings on one line',
    code: `const pair = map(
    sequence(lexeme(identifier), token('='), lexeme(slug)),
    ([key, , value]) => [key, value],
);

map(separatedBy(pair, token(';')), Object.fromEntries)`,
    input: 'mode = strict; level = 3; name = my-site',
};

export const calculator: Example = {
    title: 'Calculator',
    description: 'Precedence, powers, percentages, constants and functions.',
    code: `const neg = value(token('-'), (n) => -n);
const percent = value(token('%'), (n) => n / 100);
const pow = value(token('^'), (l, r) => l ** r);
const mul = value(token('*'), (l, r) => l * r);
const div = value(token('/'), (l, r) => l / r);
const add = value(token('+'), (l, r) => l + r);
const sub = value(token('-'), (l, r) => l - r);
const constants = { pi: Math.PI, e: Math.E };
const functions = { sqrt: Math.sqrt, max: Math.max, min: Math.min };

const { expression } = grammar({
    call: (p) =>
        map(
            sequence(
                refine(identifier, (name) => functions[name], 'function'),
                parenthesized(separatedBy(p.expression, token(','))),
            ),
            ([fn, args]) => fn(...args),
        ),
    constant: () =>
        refine(identifier, (name) => constants[name], 'constant'),
    atom: (p) =>
        lexeme(
            choice(number, p.call, p.constant, parenthesized(p.expression)),
        ),
    expression: (p) =>
        operators(p.atom, [
            { postfix: percent },
            { right: pow },
            { prefix: neg },
            { left: choice(mul, div) },
            { left: choice(add, sub) },
        ]),
});

expression`,
    input: 'max(sqrt(9 + 16), pi) * 2 ^ 2 - 50%',
};

/** The feature grid breaks this one on purpose to show an error. */
export const keyValue: Example = {
    title: 'Key-value config',
    code: `const pair = map(
    sequence(lexeme(identifier), token('='), lexeme(slug)),
    ([key, , value]) => [key, value],
);

map(many(pair), Object.fromEntries)`,
    input: 'mode = strict\nlevel = 3\nname = my-site',
};

export const examples: Example[] = [
    {
        title: 'CSV row',
        description:
            'Split a line on commas, keeping the commas inside quotes.',
        code: `const quotedField = surrounded(char('"'), takeWhile((c) => c !== '"'));
const plainField = takeWhile((c) => c !== ',');

separatedBy(choice(quotedField, plainField), char(','))`,
        input: 'Ada,"Lovelace, Ada",1815,London',
    },
    {
        title: 'JSON',
        description:
            'Objects, arrays, strings, numbers and booleans in one grammar.',
        code: `const { json } = grammar({
    json: (p) =>
        lexeme(choice(p.object, p.array, p.string, number, bool, p.nil)),
    nil: () => map(string('null'), () => null),
    // no escape sequences, to keep it short
    string: () => surrounded(char('"'), takeWhile((c) => c !== '"')),
    list: (p) => separatedBy(p.json, token(',')),
    array: (p) => inner(token('['), p.list, token(']')),
    entry: (p) => sequence(lexeme(p.string), right(token(':'), p.json)),
    entries: (p) => separatedBy(p.entry, token(',')),
    object: (p) =>
        map(inner(token('{'), p.entries, token('}')), Object.fromEntries),
});

json`,
        input: JSON.stringify(
            {
                name: 'unitas',
                tags: ['ts', 'parser'],
                stars: 42,
                stable: false,
                fork: null,
            },
            null,
            2,
        ),
    },
    {
        title: '.env file',
        description:
            'Keys and values over several lines, skipping comments and blank lines.',
        code: `const key = regex(/[A-Z_][A-Z0-9_]*/);
const quotedValue = surrounded(char('"'), takeWhile((c) => c !== '"'));
const value = choice(quotedValue, regex(/[^\\s#]*/));
const entry = sequence(key, right(char('='), value));
const skipped = map(regex(/(#.*)?/), () => null);

map(separatedBy(choice(entry, skipped), nl), (rows) =>
    Object.fromEntries(rows.filter(Boolean)),
)`,
        input: '# database\nDB_HOST=localhost\nDB_PORT=5432\n\nAPP_NAME="unitas demo"',
    },
    {
        title: 'Query string',
        description: 'Turn `?a=1&b=2` into an object.',
        code: `const pair = sequence(
    takeWhile((c) => c !== '=' && c !== '&'),
    right(char('='), takeWhile((c) => c !== '&')),
);

map(right(char('?'), separatedBy(pair, char('&'))), Object.fromEntries)`,
        input: '?q=parser&page=2&sort=desc',
    },
    {
        title: 'URL',
        description:
            'Scheme, host, port, path, query and fragment, built into an object with `node`.',
        code: `const notIn = (chars) => takeWhile((c) => !chars.includes(c));

node('url', {
    scheme: left(regex(/[a-z][a-z0-9+.-]*/i), string('://')),
    host: notIn(':/?#'),
    port: optional(right(char(':'), integer)),
    path: notIn('?#'),
    query: optional(right(char('?'), notIn('#'))),
    fragment: optional(right(char('#'), rest)),
})`,
        input: 'https://api.example.com:8443/v1/users?id=7#profile',
    },
    {
        title: 'HTTP request',
        description:
            'Method, path and protocol version from the first line of a request.',
        code: `const verb = lexeme(oneOf(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']));
const target = lexeme(takeWhile((c) => c !== ' '));
const version = right(string('HTTP/'), float);

map(
    sequence(verb, target, version),
    ([method, path, http]) => ({ method, path, http }),
)`,
        input: 'GET /api/users?page=2 HTTP/1.1',
    },
    {
        title: 'SQL query',
        description:
            'Keywords in any case with `caseless`, columns, table and a condition.',
        code: `const keyword = (text) => lexeme(caseless(text));
const name = lexeme(identifier);
const quotedText = surrounded(char("'"), takeWhile((c) => c !== "'"));
const literal = lexeme(choice(number, quotedText));
const condition = map(
    sequence(name, right(token('='), literal)),
    ([column, equals]) => ({ column, equals }),
);
const columns = choice(token('*'), separatedBy(name, token(',')));
const query = sequence(
    right(keyword('select'), columns),
    right(keyword('from'), name),
    optional(right(keyword('where'), condition)),
);

map(query, ([columns, table, where]) => ({ columns, table, where }))`,
        input: "Select id, name FROM users where name = 'Ada'",
    },
    {
        title: 'Log line',
        description: 'Pull the time, level and message out of a log line.',
        code: `const time = lexeme(bracketed(takeWhile((c) => c !== ']')));
const severity = lexeme(oneOf(['DEBUG', 'INFO', 'WARN', 'ERROR']));

map(
    sequence(time, severity, rest),
    ([at, level, message]) => ({ at, level, message }),
)`,
        input: '[2026-12-11 09:14:02] ERROR connection refused: db:5432',
    },
    {
        title: 'Commit message',
        description:
            'Type, scope, breaking-change mark and subject of a Conventional Commit.',
        code: `const kind = regex(/[a-z]+/);
const scope = optional(parenthesized(regex(/[\\w-]+/)));
const breaking = flag(char('!'));
const subject = right(token(':'), rest);

const commit = sequence(kind, scope, breaking, subject);

map(commit, ([type, scope, breaking, subject]) => ({
    type,
    scope,
    breaking,
    subject,
}))`,
        input: 'feat(parser)!: pick the longest match in oneOf',
    },
    {
        title: 'Shell command',
        description:
            'Split a command line into arguments, keeping quoted ones whole.',
        code: `const quotedArg = surrounded(char('"'), takeWhile((c) => c !== '"'));
const bareArg = regex(/[^\\s"]+/);

many(lexeme(choice(quotedArg, bareArg)))`,
        input: 'git commit -m "fix: handle empty input" --amend',
    },
    {
        title: 'Semver',
        description: 'Major, minor, patch and an optional pre-release tag.',
        code: `const semver = sequence(
    integer,
    right(char('.'), integer),
    right(char('.'), integer),
    optional(right(char('-'), slug)),
);

map(semver, ([major, minor, patch, pre]) => ({ major, minor, patch, pre }))`,
        input: '2.14.0-rc-1',
    },
    {
        title: 'Duration',
        description: 'Add up `1h 30m 15s` into seconds while parsing.',
        code: `const seconds = { h: 3600, m: 60, s: 1 };
const part = map(
    sequence(integer, oneOf(['h', 'm', 's'])),
    ([amount, unit]) => amount * seconds[unit],
);

fold(lexeme(part), 0, (total, value) => total + value)`,
        input: '1h 30m 15s',
    },
    {
        title: 'Cron',
        description: 'The five fields of a cron schedule, by name.',
        code: `const field = lexeme(regex(/[\\d*\\/,-]+/));

map(exactly(field, 5), ([minute, hour, day, month, weekday]) => ({
    minute,
    hour,
    day,
    month,
    weekday,
}))`,
        input: '*/15 9-17 * * 1-5',
    },
    {
        title: 'Hex colour',
        description:
            'Read the three channels with a regex and its capture groups.',
        code: `map(
    groups(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i),
    (channels) => channels.map((hex) => parseInt(hex, 16)),
)`,
        input: '#1e90ff',
    },
    {
        title: 'Coordinates',
        description:
            'Degrees with a compass letter, turned into signed numbers.',
        code: `const degrees = left(float, lexeme(char('°')));
const signed = (negative) => ([value, letter]) =>
    letter === negative ? -value : value;
const lat = map(sequence(degrees, oneOf(['N', 'S'])), signed('S'));
const lon = map(sequence(degrees, oneOf(['E', 'W'])), signed('W'));

map(sequence(lat, right(token(','), lon)), ([lat, lon]) => ({ lat, lon }))`,
        input: '40.7128° N, 74.0060° W',
    },
    {
        title: 'Task flags',
        description:
            '`/tag` and `!priority` in any order, abbreviations allowed.',
        code: `optionalPermutation({
    tag: right(char('/'), term(abbreviation(['todo', 'done', 'idea']))),
    priority: right(char('!'), term(abbreviation(['high', 'low']))),
})`,
        input: '!hi /do',
    },
    {
        title: 'Source positions',
        description:
            'Each key and value with its start and end offset, to underline it in an editor.',
        code: `const field = lexeme(spanned(identifier));
const setting = lexeme(spanned(slug));
const pair = sequence(field, right(token('='), setting));

map(separatedBy(pair, token(';')), (pairs) =>
    pairs.map(([key, value]) => ({ key, value })),
)`,
        input: 'mode = strict; name = my-site',
    },
    {
        title: 'Trace',
        description: 'Log every attempt a parser makes, to see where it stops.',
        code: "separatedBy(trace('item', digits), char(','))",
        input: '1,2,x',
    },
];
