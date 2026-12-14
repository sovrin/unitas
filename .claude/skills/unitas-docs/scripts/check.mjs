// Flags exports whose description breaks a mechanical house rule. Reads the generated catalog,
// so run `npm run generate:readme` first. Exit code 1 when anything is flagged.
import { readFileSync } from 'node:fs';

const MAX_SUMMARY = 90;
const FRAGMENT = /^(A|An|Parser|Zero|One|Pattern|Error)\b/;
const THIRD_PERSON = /^[A-Z][a-z]*[^s]s\b/;
const NOUN_EXPORTS = new Set(['ParseError']);
const NOT_VERBS = /^(Always)\b/;

export const summary = (description) =>
    description.split(/(?<=\.)\s+(?=[A-Z])/)[0];

const sentences = (description) =>
    description.split(/(?<=\.)\s+(?=[A-Z])/).length;

// A variant and its base must differ only in their count words.
const pairKey = (text) =>
    summary(text)
        .replace(/\b(zero|one) or more\b/gi, 'N')
        .replace(/\s*\((fails on empty input|never fails)\)/gi, '');

export const check = ({ name, description, example }, byName) => {
    const problems = [];
    const first = summary(description);
    if (first.length > MAX_SUMMARY)
        problems.push(`summary is ${first.length} characters`);
    if (/[–—]/.test(description)) problems.push('has an em or en dash');
    if (!NOUN_EXPORTS.has(name) && FRAGMENT.test(first))
        problems.push('starts with a fragment');
    if (
        !NOUN_EXPORTS.has(name) &&
        !NOT_VERBS.test(first) &&
        THIRD_PERSON.test(first)
    )
        problems.push('third person, not imperative');
    if (sentences(description) > 3)
        problems.push(`${sentences(description)} sentences`);
    if (!example.trim()) problems.push('no example');
    const base = name.endsWith('1') && byName.get(name.slice(0, -1));
    if (base && pairKey(base.description) !== pairKey(description)) {
        problems.push(`does not mirror \`${base.name}\``);
    }
    return problems;
};

const run = () => {
    const { exports } = JSON.parse(readFileSync('mcp/catalog.json', 'utf8'));
    const byName = new Map(exports.map((item) => [item.name, item]));
    const flagged = exports
        .map((item) => ({ item, problems: check(item, byName) }))
        .filter(({ problems }) => problems.length);
    for (const { item, problems } of flagged) {
        console.log(`${item.file}  ${item.name}: ${problems.join('; ')}`);
    }
    console.log(`\n${flagged.length} of ${exports.length} exports flagged`);
    process.exitCode = flagged.length ? 1 : 0;
};

if (import.meta.url === `file://${process.argv[1]}`) run();
