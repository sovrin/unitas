// Works out the type of each name the site's examples define, so a hover can show
// `Parser<number>` instead of only the source. The examples are plain JavaScript,
// so the compiler often only knows `any`; then the type comes from the values the
// parser actually produced on the example's own input. Run after changing an
// example: npm run types
import { writeFileSync } from 'node:fs';
import ts from 'typescript';

// Nuxt auto-imports the site's utils load; none matter for types.
Object.assign(globalThis, { leafHues: () => new Map(), catalogExports: [] });

const examples = await import('../app/utils/examples.ts');
const { buildSteps, codeAt } = await import('../app/utils/build.ts');
const { definitionKey } = await import('../app/utils/definitionKey.ts');
const { definitions } = await import('../app/utils/definitions.ts');

const ENTRIES = [
    'unitas',
    'unitas/terminals',
    'unitas/primitives',
    'unitas/combinators',
    'unitas/utils',
];
const exportsOf = Object.fromEntries(
    await Promise.all(
        ENTRIES.map(async (entry) => [entry, Object.keys(await import(entry))]),
    ),
);

// Each program with every input it is shown with (two steps can share one program).
const programs = new Map<string, string[]>();
for (const [code, input] of [
    ...[
        examples.config,
        examples.calculator,
        examples.keyValue,
        ...examples.examples,
    ].map((e) => [e.code, e.input] as const),
    ...buildSteps.map((step, at) => [codeAt(at), step.input] as const),
]) {
    programs.set(code, [...(programs.get(code) ?? []), input]);
}

const modules = await Promise.all(ENTRIES.map((entry) => import(entry)));
const scope = Object.assign({}, ...modules);
const parse = scope.parse;

/** Names the code defines: consts, destructured consts, and grammar rules. */
const definedNames = (code: string) =>
    new Set([
        ...[...code.matchAll(/const (\w+) =/g)].map((m) => m[1]!),
        ...[...code.matchAll(/const \{([^}]+)\} =/g)].flatMap((m) =>
            m[1]!.split(',').map((n) => n.trim()),
        ),
        ...[...code.matchAll(/^\s*(\w+): \([^)]*\) =>/gm)].map((m) => m[1]!),
    ]);

// Inside the project, so 'unitas' resolves from node_modules.
const FILE = `${process.cwd()}/__example__.ts`;

const typesOf = (code: string) => {
    const defined = definedNames(code);
    const used = new Set(code.match(/[A-Za-z_$][\w$]*/g));
    const imports = ENTRIES.map((entry) => {
        const names = exportsOf[entry].filter(
            (name: string) => used.has(name) && !defined.has(name),
        );
        return names.length
            ? `import { ${names.join(', ')} } from '${entry}';`
            : '';
    }).join('\n');
    const source = `${imports}\n${code}\n`;

    const host = ts.createCompilerHost({});
    const readFile = host.readFile;
    host.readFile = (name) => (name === FILE ? source : readFile(name));
    host.fileExists = (
        (exists) => (name: string) =>
            name === FILE || exists(name)
    )(host.fileExists);
    host.getCurrentDirectory = () => process.cwd();
    const program = ts.createProgram(
        [FILE],
        {
            target: ts.ScriptTarget.ESNext,
            module: ts.ModuleKind.ESNext,
            moduleResolution: ts.ModuleResolutionKind.Bundler,
            strict: false,
            noEmit: true,
            skipLibCheck: true,
        },
        host,
    );
    const checker = program.getTypeChecker();
    const file = program.getSourceFile(FILE)!;

    const found: Record<string, string> = {};
    const declared: Record<string, string> = {};
    const visit = (node: ts.Node) => {
        if (ts.isIdentifier(node) && defined.has(node.text)) {
            const type = checker.typeToString(
                checker.getTypeAtLocation(node),
                undefined,
                ts.TypeFormatFlags.NoTruncation,
            );
            const parent = node.parent;
            const isDeclaration =
                (ts.isVariableDeclaration(parent) && parent.name === node) ||
                ts.isBindingElement(parent) ||
                (ts.isPropertyAssignment(parent) && parent.name === node);
            // A use (`p.call`, `add`) shows the parser itself; a rule's declaration is its function.
            if (isDeclaration) declared[node.text] ??= type;
            else found[node.text] ??= type;
        }
        ts.forEachChild(node, visit);
    };
    visit(file);
    return { ...declared, ...found };
};

/** A type written out from values seen at runtime, e.g. `[string, string]` or `number`. */
const describe = (value: unknown, depth = 0): string => {
    if (value === null) return 'null';
    if (typeof value === 'function') {
        const source = String(value);
        return source.length <= 40
            ? source
            : `(${'_, '.repeat(value.length).slice(0, -2)}) => …`;
    }
    if (Array.isArray(value)) {
        if (depth > 1) return 'unknown[]';
        const kinds = [
            ...new Set(value.map((item) => describe(item, depth + 1))),
        ];
        if (kinds.length === 0) return 'never[]';
        if (kinds.length === 1) return `${kinds[0]}[]`;
        return value.length <= 4
            ? `[${value.map((item) => describe(item, depth + 1)).join(', ')}]`
            : `(${kinds.join(' | ')})[]`;
    }
    if (typeof value === 'object') {
        if (depth > 1) return 'object';
        const entries = Object.entries(value as object);
        const shown = entries
            .slice(0, 5)
            .map(([key, item]) => `${key}: ${describe(item, depth + 1)}`);
        return `{ ${shown.join('; ')}${entries.length > 5 ? '; …' : ''} }`;
    }
    return typeof value;
};

/** Wraps every const and grammar rule in `spyOn(name, …)`, using the compiler's own AST. */
const instrument = (code: string) => {
    const file = ts.createSourceFile(
        'x.ts',
        code,
        ts.ScriptTarget.ESNext,
        true,
    );
    const spy = (name: string, expression: ts.Expression) =>
        ts.factory.createCallExpression(
            ts.factory.createIdentifier('spyOn'),
            undefined,
            [ts.factory.createStringLiteral(name), expression],
        );
    const transformer: ts.TransformerFactory<ts.SourceFile> = (context) => {
        const visit = (node: ts.Node): ts.Node => {
            node = ts.visitEachChild(node, visit, context);
            if (
                ts.isVariableDeclaration(node) &&
                ts.isIdentifier(node.name) &&
                node.initializer
            ) {
                return ts.factory.updateVariableDeclaration(
                    node,
                    node.name,
                    node.exclamationToken,
                    node.type,
                    spy(node.name.text, node.initializer),
                );
            }
            if (
                ts.isPropertyAssignment(node) &&
                ts.isIdentifier(node.name) &&
                ts.isArrowFunction(node.initializer) &&
                !ts.isBlock(node.initializer.body)
            ) {
                const arrow = node.initializer;
                return ts.factory.updatePropertyAssignment(
                    node,
                    node.name,
                    ts.factory.updateArrowFunction(
                        arrow,
                        arrow.modifiers,
                        arrow.typeParameters,
                        arrow.parameters,
                        arrow.type,
                        arrow.equalsGreaterThanToken,
                        spy(node.name.text, arrow.body),
                    ),
                );
            }
            return node;
        };
        return (root) => ts.visitNode(root, visit) as ts.SourceFile;
    };
    // Each name's own source text, so the same definition in another program can share what it produced.
    const sources = new Map<string, string>();
    const collect = (node: ts.Node) => {
        if (
            ts.isVariableDeclaration(node) &&
            ts.isIdentifier(node.name) &&
            node.initializer
        ) {
            sources.set(node.name.text, node.initializer.getText(file));
        } else if (
            ts.isPropertyAssignment(node) &&
            ts.isIdentifier(node.name)
        ) {
            sources.set(node.name.text, node.initializer.getText(file));
        }
        ts.forEachChild(node, collect);
    };
    collect(file);
    const [result] = ts.transform(file, [transformer]).transformed;
    return { code: ts.createPrinter().printFile(result!), sources };
};

/** What each named parser produced while parsing the example's input. */
// The same definition (name and source) produces the same kind of value in every program.
const bySource = new Map<string, string>();

const observed = (code: string, inputs: string[]) => {
    const instrumented = instrument(code);
    const seen = new Map<string, Set<string>>();
    const spyOn = (name: string, value: unknown) => {
        if (typeof value !== 'function') return value;
        return (...args: unknown[]) => {
            const result = (value as (...a: unknown[]) => unknown)(...args);
            if (
                result &&
                typeof result === 'object' &&
                (result as { ok?: unknown }).ok === true &&
                'value' in result
            ) {
                const kinds = seen.get(name) ?? new Set<string>();
                kinds.add(describe((result as { value: unknown }).value));
                seen.set(name, kinds);
            }
            return result;
        };
    };
    try {
        const names = Object.keys(scope);
        const parser = new Function(
            ...names,
            'spyOn',
            '$code',
            'return eval($code)',
        )(...Object.values(scope), spyOn, instrumented.code);
        for (const input of inputs) parse(parser, input);
    } catch (error) {
        console.warn('could not run an example:', (error as Error).message);
    }
    const typed = new Map(
        [...seen].map(([name, kinds]) => [
            name,
            `Parser<${[...kinds].slice(0, 3).join(' | ')}>`,
        ]),
    );
    for (const [name, type] of typed)
        bySource.set(`${name}\u0000${instrumented.sources.get(name)}`, type);
    return { typed, sources: instrumented.sources };
};

const vague = (type: string) => /\bany\b|\bunknown\b/.test(type);

type Typed = { type: string; from: 'compiler' | 'sample' };

// Run everything first, so a definition that never runs on its own input can borrow what it produced elsewhere.
const runs = [...programs].map(([code, inputs]) => ({
    code,
    compiled: typesOf(code),
    ...observed(code, inputs),
}));

// Keyed by name and definition, so any block showing that definition finds its type.
const types: Record<string, Typed> = {};
for (const { code, compiled, typed, sources } of runs) {
    const merged: Record<string, Typed> = {};
    for (const name of new Set([...Object.keys(compiled), ...sources.keys()])) {
        const fromCompiler = compiled[name];
        const fromSample =
            typed.get(name) ??
            bySource.get(`${name}\u0000${sources.get(name)}`);
        if (fromCompiler && !vague(fromCompiler))
            merged[name] = { type: fromCompiler, from: 'compiler' };
        else if (fromSample)
            merged[name] = { type: fromSample, from: 'sample' };
    }
    const shown = definitions(code);
    for (const [name, type] of Object.entries(merged)) {
        const definition = shown.get(name);
        if (definition) types[definitionKey(name, definition)] ??= type;
    }
}

writeFileSync(
    new URL('../app/utils/example-types.json', import.meta.url),
    `${JSON.stringify(types, null, 2)}\n`,
);
console.log(
    `typed ${Object.keys(types).length} definitions in ${programs.size} programs`,
);
