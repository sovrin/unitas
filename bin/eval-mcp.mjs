// Retrieval eval for the MCP server: does `find` rank a right export near the
// top, and does `describe` resolve names from other parser libraries?
// Prints scores to compare before and after a change; it asserts nothing.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const SERVER = fileURLToPath(new URL('../mcp/server.mjs', import.meta.url));

// [problem as an agent would phrase it, exports that would be a right answer]
const QUERIES = [
    [
        'parse a comma separated list of numbers',
        ['separatedBy', 'separatedBy1'],
    ],
    [
        'list of items where a trailing comma is allowed',
        ['separatedEndBy', 'separatedEndBy1'],
    ],
    ["keyword like 'if' that must not match the start of 'iffy'", ['word']],
    ['case-insensitive SQL keyword SELECT', ['caseless']],
    ['skip whitespace after each token', ['lexeme', 'token']],
    [
        'arithmetic expression with + - * / and precedence',
        ['operators', 'chainLeft1', 'chainLeft'],
    ],
    [
        'right associative exponent operator',
        ['chainRight1', 'chainRight', 'operators'],
    ],
    ['unary minus in front of a number', ['prefix', 'operators']],
    ['string in double quotes', ['quoted', 'surrounded']],
    ['expression inside parentheses', ['parenthesized', 'surrounded']],
    ['array literal in square brackets', ['bracketed']],
    ['object body in curly braces', ['braced']],
    ['repeat a parser zero or more times', ['many']],
    ['at least one occurrence', ['many1']],
    ['exactly three digits', ['exactly']],
    ['between 2 and 4 repetitions', ['manyBetween']],
    [
        'read items until a closing marker',
        ['manyTill', 'until', 'separatedUntil'],
    ],
    ['optional sign before a number', ['optional', 'flag']],
    ['try several alternatives in order', ['choice']],
    ['look ahead without consuming input', ['peek']],
    ['succeed only if the next thing is not a digit', ['not']],
    ['transform the parsed value', ['map']],
    ['replace the result with a constant', ['value']],
    ['build an AST node with a type field', ['node']],
    [
        'check the parsed number is in range, otherwise fail',
        ['validate', 'refine'],
    ],
    ['look up a parsed word in a table and fail if it is missing', ['refine']],
    ['mutually recursive grammar rules', ['grammar', 'lazy']],
    ['parser that refers to itself', ['lazy', 'grammar']],
    ['cache results to avoid exponential backtracking', ['memoize']],
    ['nicer error message for a parser', ['label']],
    [
        'line and column of a parse error',
        ['parse', 'locate', 'ParseError', 'format'],
    ],
    ['parse without throwing an exception', ['parse']],
    ['debug which branch the parser takes', ['trace']],
    [
        'ISO date 2026-10-02 split into year month day',
        ['groups', 'namedGroups'],
    ],
    ['regex with named capture groups', ['namedGroups']],
    ['git style command abbreviations like st for status', ['abbreviation']],
    ['flags in any order, each at most once', ['optionalPermutation']],
    ['attributes in any order, all of them required', ['permutation']],
    ['word that ends at whitespace or the end of input', ['term']],
    ['start and end offsets of a parsed node', ['spanned']],
    ['parse an integer', ['integer', 'digits', 'number']],
    ['decimal floating point number', ['float', 'number']],
    ['true or false', ['bool']],
    ['variable name', ['identifier']],
    ['kebab-case slug like my-post-42', ['slug']],
    ['end of input', ['eof']],
    ['line break or end of line', ['eol', 'nl', 'crlf']],
    ['rest of the current line', ['line']],
    ['hexadecimal digits', ['hexDigits', 'hexDigit']],
    ['one character from a set of characters', ['charOf']],
    ['any character except a quote', ['noneOf']],
    ['character matching a predicate function', ['satisfy']],
    ['take the next n characters', ['take']],
    ['consume characters while a condition holds', ['takeWhile']],
    ['text up to a delimiter string', ['takeUntil']],
    ['keep only the middle of three results', ['inner', 'nth']],
    ['keep the left result of two parsers', ['left']],
    ['join an array of strings into one string', ['join', 'concat', 'fuse']],
    ['sum numbers while parsing them', ['fold', 'fold1']],
    [
        'length-prefixed field, next parser depends on the parsed length',
        ['bind'],
    ],
    ['ignore the parsed value', ['skip', 'consume']],
    ['default value when the parser fails', ['recover', 'optional']],
    ['current position in the input', ['position']],
    ['apply several functions to the result in a row', ['pipe']],
    ['pick an element of a tuple result', ['pick', 'nth']],
];

// [name from another parser library, unitas exports that do that job]
const FOREIGN = [
    // Parsec / Megaparsec
    ['sepBy', ['separatedBy']],
    ['sepBy1', ['separatedBy1']],
    ['sepEndBy', ['separatedEndBy']],
    ['endBy', ['endBy']],
    ['between', ['surrounded']],
    ['chainl1', ['chainLeft1']],
    ['chainr1', ['chainRight1']],
    ['option', ['optional', 'recover']],
    ['optionMaybe', ['optional']],
    ['lookAhead', ['peek']],
    ['notFollowedBy', ['not']],
    ['count', ['exactly']],
    ['manyTill', ['manyTill']],
    ['skipMany', ['skipMany']],
    ['try', ['choice']],
    ['eof', ['eof']],
    ['satisfy', ['satisfy']],
    ['noneOf', ['noneOf']],
    ['symbol', ['token']],
    ['string', ['string']],
    ['char', ['char']],
    ['choice', ['choice']],
    ['label', ['label']],
    ['getPosition', ['position']],
    ['makeExprParser', ['operators']],
    ['buildExpressionParser', ['operators']],
    ["string'", ['caseless']],
    ['hidden', ['label']],
    ['dbg', ['trace']],
    // Parsimmon / arcsecond
    ['alt', ['choice']],
    ['seq', ['sequence']],
    ['seqObj', ['node']],
    ['regexp', ['regex']],
    ['optWhitespace', ['whitespaces', 'spaces']],
    ['index', ['position']],
    ['mark', ['spanned']],
    ['of', ['pure']],
    ['succeed', ['pure']],
    ['fail', ['reject', 'failure']],
    ['lookahead', ['peek']],
    ['any', ['anyChar']],
    ['all', ['rest']],
    ['times', ['exactly']],
    ['atLeast', ['manyAtLeast']],
    ['atMost', ['manyAtMost']],
    ['wrap', ['surrounded']],
    ['trim', ['padded']],
    ['desc', ['label']],
    ['tie', ['concat']],
    ['chain', ['bind']],
    ['result', ['value']],
    ['fallback', ['recover']],
    ['anyOfString', ['charOf']],
    ['letters', ['letters']],
];

const server = spawn(process.execPath, [SERVER]);
const pending = new Map();
createInterface({ input: server.stdout }).on('line', (line) => {
    const message = JSON.parse(line);
    pending.get(message.id)?.(message);
});
let nextId = 0;
const call = (name, args) =>
    new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        server.stdin.write(
            `${JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })}\n`,
        );
    });

let top1 = 0,
    top3 = 0,
    top8 = 0,
    reciprocal = 0;
const misses = [];
const found = await Promise.all(
    QUERIES.map(([problem]) => call('find', { problem, limit: 8 })),
);
for (const [i, [problem, expected]] of QUERIES.entries()) {
    const { result } = found[i];
    const ranked = [...result.content[0].text.matchAll(/^## (\S+)/gm)].map(
        ([, name]) => name,
    );
    const rank = ranked.findIndex((name) => expected.includes(name));
    if (rank === 0) top1++;
    if (rank >= 0 && rank < 3) top3++;
    if (rank >= 0) {
        top8++;
        reciprocal += 1 / (rank + 1);
    }
    if (rank !== 0)
        misses.push({
            problem,
            expected: expected.join('/'),
            rank: rank < 0 ? '-' : rank + 1,
            got: ranked.slice(0, 3).join(', '),
        });
}

let resolved = 0;
const unresolved = [];
const described = await Promise.all(
    FOREIGN.map(([name]) => call('describe', { name })),
);
for (const [i, [name, expected]] of FOREIGN.entries()) {
    const { result } = described[i];
    const [, got] = result.content[0].text.match(/^# (\S+)/) || [];
    if (!result.isError && expected.includes(got)) resolved++;
    else
        unresolved.push(
            `${name} → ${expected.join('/')} (got ${result.isError ? 'nothing' : got})`,
        );
}
server.kill();

const pct = (n, of) => `${((100 * n) / of).toFixed(0)}% (${n}/${of})`;
console.log(`find: ${QUERIES.length} queries`);
console.log(
    `  top-1 ${pct(top1, QUERIES.length)}  top-3 ${pct(top3, QUERIES.length)}  top-8 ${pct(top8, QUERIES.length)}  MRR ${(reciprocal / QUERIES.length).toFixed(2)}`,
);
console.log('  not first:');
for (const m of misses)
    console.log(
        `    [${m.rank}] ${m.problem} → want ${m.expected}; got ${m.got}`,
    );
console.log(
    `describe: ${pct(resolved, FOREIGN.length)} foreign names resolved`,
);
for (const u of unresolved) console.log(`    ${u}`);
