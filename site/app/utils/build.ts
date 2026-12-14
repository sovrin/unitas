/** A line of the finished calculator, present from step `from` until before `until`. */
type Line = { text: string; from: number; until?: number };

export type BuildStep = {
    title: string;
    /** Explanation; backticks mark code. */
    text: string;
    input: string;
};

// The calculator from examples.ts, in the order its lines are needed.
export const buildLines: Line[] = [
    { text: "const neg = value(token('-'), (n) => -n);", from: 5 },
    { text: "const percent = value(token('%'), (n) => n / 100);", from: 6 },
    { text: "const pow = value(token('^'), (l, r) => l ** r);", from: 4 },
    { text: "const mul = value(token('*'), (l, r) => l * r);", from: 2 },
    { text: "const div = value(token('/'), (l, r) => l / r);", from: 3 },
    { text: "const add = value(token('+'), (l, r) => l + r);", from: 1 },
    { text: "const sub = value(token('-'), (l, r) => l - r);", from: 3 },
    { text: 'const constants = { pi: Math.PI, e: Math.E };', from: 9 },
    {
        text: 'const functions = { sqrt: Math.sqrt, max: Math.max, min: Math.min };',
        from: 10,
    },
    { text: '', from: 1 },
    { text: 'const atom = lexeme(number);', from: 0, until: 7 },
    { text: '', from: 0, until: 7 },
    { text: 'atom', from: 0, until: 1 },
    { text: 'chainLeft1(atom, add)', from: 1, until: 2 },
    { text: 'operators(atom, [', from: 2, until: 7 },
    { text: '    { postfix: percent },', from: 6, until: 7 },
    { text: '    { right: pow },', from: 4, until: 7 },
    { text: '    { prefix: neg },', from: 5, until: 7 },
    { text: '    { left: mul },', from: 2, until: 3 },
    { text: '    { left: add },', from: 2, until: 3 },
    { text: '    { left: choice(mul, div) },', from: 3, until: 7 },
    { text: '    { left: choice(add, sub) },', from: 3, until: 7 },
    { text: '])', from: 2, until: 7 },
    { text: 'const { expression } = grammar({', from: 7 },
    { text: '    call: (p) =>', from: 8 },
    { text: '        map(', from: 8 },
    {
        text: "            right(word('sqrt'), parenthesized(p.expression)),",
        from: 8,
        until: 10,
    },
    { text: '            Math.sqrt,', from: 8, until: 10 },
    { text: '            sequence(', from: 10 },
    {
        text: "                refine(identifier, (name) => functions[name], 'function'),",
        from: 10,
    },
    {
        text: "                parenthesized(separatedBy(p.expression, token(','))),",
        from: 10,
    },
    { text: '            ),', from: 10 },
    { text: '            ([fn, args]) => fn(...args),', from: 10 },
    { text: '        ),', from: 8 },
    { text: '    constant: () =>', from: 9 },
    {
        text: "        refine(identifier, (name) => constants[name], 'constant'),",
        from: 9,
    },
    {
        text: '    atom: (p) => lexeme(choice(number, parenthesized(p.expression))),',
        from: 7,
        until: 8,
    },
    { text: '    atom: (p) =>', from: 8 },
    {
        text: '        lexeme(choice(number, p.call, parenthesized(p.expression))),',
        from: 8,
        until: 9,
    },
    { text: '        lexeme(', from: 9 },
    {
        text: '            choice(number, p.call, p.constant, parenthesized(p.expression)),',
        from: 9,
    },
    { text: '        ),', from: 9 },
    { text: '    expression: (p) =>', from: 7 },
    { text: '        operators(p.atom, [', from: 7 },
    { text: '            { postfix: percent },', from: 7 },
    { text: '            { right: pow },', from: 7 },
    { text: '            { prefix: neg },', from: 7 },
    { text: '            { left: choice(mul, div) },', from: 7 },
    { text: '            { left: choice(add, sub) },', from: 7 },
    { text: '        ]),', from: 7 },
    { text: '});', from: 7 },
    { text: '', from: 7 },
    { text: 'expression', from: 7 },
];

export const buildSteps: BuildStep[] = [
    {
        title: 'Start with a number',
        text: '`number` is a ready-made primitive for integers and decimals. `lexeme` also skips the spaces after it, so the operators added next can have spaces around them.',
        input: '42',
    },
    {
        title: 'Add an operator',
        text: "`token('+')` matches the symbol and `value` swaps it for the function that applies it. `chainLeft1` reads numbers joined by that operator and folds them from the left.",
        input: '1 + 2 + 3',
    },
    {
        title: 'Precedence',
        text: '`operators` takes a precedence table, tightest level first. `*` sits above `+`, so `2 * 3` is grouped before the addition.',
        input: '1 + 2 * 3',
    },
    {
        title: 'More operators',
        text: '`choice` tries each parser in turn, so `*` and `/` live on one level and `+` and `-` on the next.',
        input: '8 - 6 / 2',
    },
    {
        title: 'Powers',
        text: 'A `right` level groups from the right, as powers should: `2 ^ 3 ^ 2` is `2 ^ 9`, not `8 ^ 2`. It sits above `*`, so it binds tighter.',
        input: '2 ^ 3 ^ 2',
    },
    {
        title: 'Negative numbers',
        text: 'A `prefix` level applies `neg` to the operand after it. It sits below powers, so `-2 ^ 2` is `-(2 ^ 2)`, as in maths, and above `*`, so `-2 ^ 2 * 3` is `-4 * 3`.',
        input: '-2 ^ 2 * 3',
    },
    {
        title: 'Percentages',
        text: 'A `postfix` level applies its operator to the operand in front of it. `50%` becomes `0.5` before any other operator sees it.',
        input: '50% * 8',
    },
    {
        title: 'Parentheses',
        text: 'An atom can now be a whole expression in brackets, so the grammar has to refer to itself. In `grammar`, rules reach each other through `p`, in any order.',
        input: '2 * (3 + 4) - 1',
    },
    {
        title: 'Functions',
        text: 'A new rule, `call`, reads `sqrt` and an expression in brackets. `word` makes sure `sqrt` is a whole word, and `map` hands the value to `Math.sqrt`.',
        input: 'sqrt(9 + 16) * 2',
    },
    {
        title: 'Constants',
        text: '`identifier` reads a whole name and `refine` looks it up in `constants`, failing when the name is not there. A constant is one more kind of atom.',
        input: 'pi * 2 ^ 2',
    },
    {
        title: 'Functions with arguments',
        text: '`separatedBy` reads any number of expressions between commas. `call` looks its name up in `functions` the same way and passes it every argument, so `sqrt` becomes one entry in that table.',
        input: 'max(3, 7, 2) - min(4, 1)',
    },
    {
        title: 'Bad input',
        text: 'The error gives the position and everything that could have come next there: a bracket, a minus sign, a number, a function or a constant.',
        input: '2 * (3 + x) - 1',
    },
];

export type BuildLine = { text: string; state: 'shown' | 'new' | 'hidden' };

/** Every line with its state at `step`, so lines can animate in and out. */
export const linesAt = (step: number): BuildLine[] =>
    buildLines.map(({ text, from, until }) => ({
        text,
        state:
            from > step || (until !== undefined && step >= until)
                ? 'hidden'
                : from === step
                  ? 'new'
                  : 'shown',
    }));

export const codeAt = (step: number) =>
    linesAt(step)
        .filter(({ state }) => state !== 'hidden')
        .map(({ text }) => text)
        .join('\n');

/** One colour per terminal or primitive across all steps, from the finished code. */
export const buildHues = leafHues(
    buildLines.map(({ text }) => text).join('\n'),
);
