# Contributing to unitas

This is how to report a bug, suggest a parser or send a pull request. There is a [code of conduct](CODE_OF_CONDUCT.md), and it applies to issues and pull requests alike.

## Reporting a bug

Open an [issue](https://github.com/sovrin/unitas/issues) with a small parser that shows the bug, the input you gave it and what you expected to get back. Please add the unitas version, and the TypeScript version if it's a type error.

## Proposing a new export

Have a look at the [cheat sheet](README.md#which-function-do-i-need) first, since unitas may already have it under another name. If it doesn't, open an issue before you write the code and show what you were trying to parse and how far you got with the existing exports.

## Setup

You need Node 24 or newer and npm 11.6 or newer.

```bash
git clone https://github.com/sovrin/unitas.git
cd unitas
npm install
npm run build             # the MCP server's run tool imports dist/
npm test
```

`npm run test:watch` reruns the tests as you edit, and `npx vitest run src/combinators/map.test.ts` runs a single file.

## Making a change

Every export lives in its own file with a co-located test: `src/combinators/map.ts` and `src/combinators/map.test.ts`. A bug fix needs a test that fails without it.

If your parser calls another parser, it has to pass `ctx` on. This is easy to miss because parsing still works without it; only the error message gets worse. `src/core/propagation.test.ts` checks every call site and will tell you if you forgot one.

### Adding an export

1. Create the source file and its test.
2. Write a JSDoc block with an `@example`. The examples end up in the docs and also run as tests, so they have to be correct. There are [rules for the description](.claude/skills/unitas-docs/SKILL.md), because the README index and the MCP server use it too.
3. Add the name to the "Which function do I need?" table in `doc/README.template.md`.
4. Regenerate the files built from the source:

```bash
npm run generate:index    # index.ts barrel files
npm run generate:readme   # README.md, doc/api/ and mcp/catalog.json
npm run test:extract      # test/examples.test.ts
```

Commit the generated files along with your change. Don't edit them by hand, the next run overwrites them. That includes `README.md`: its text is in `doc/README.template.md`.

### Performance

If your change is meant to make something faster, compare it with master:

```bash
npm run bench -- --outputJson bench/baseline.json   # on master
npm run bench -- --compare bench/baseline.json      # on your branch
```

The numbers depend on your machine, and the smallest cases can differ by about 1.4× from one run to the next. Only trust large differences.

### The docs site

`site/` is a separate package with its own `package.json`, lint and format config. It uses the library from the parent folder, so run `npm run build` there first. Site dependencies never go into the root `package.json`.

## Opening a pull request

Run these before you push:

```bash
npx oxfmt path/to/changed/file.ts   # format only what you changed
npm run lint
npm run build
npm test
npm run test:types        # checks the types in dist/
```

One change per pull request, please, with a short description of what it does and why. Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org). The scope is usually the module. Some from the history:

```
feat: takeUntil, text up to a delimiter
fix(terminals): keep oneOf's literal union inside generic combinators
fix(combinators)!: unless fails when its condition is true
```

The `!` is for breaking changes. Those also need a section in `doc/MIGRATING.md` that explains how to upgrade.

Your contribution will be under the [MIT license](LICENSE), like the rest of unitas.
