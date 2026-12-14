# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm test                  # run all tests once (vitest, typecheck enabled)
npm run test:watch        # watch mode
npm run test:coverage     # coverage report
npm run test:types        # check the published type resolution (attw)

npm run build             # compile to dist/
npm run build:watch       # build in watch mode

npm run lint              # oxlint
npm run lint:fix          # auto-fix lint issues
npm run format            # oxfmt (format all files)

npm run generate:index    # regenerate all index.ts barrel files from source
npm run generate:readme   # regenerate README.md and doc/api/*.md from JSDoc examples
npm run test:extract      # extract JSDoc @examples from .js files into test/examples.test.ts
npm run eval:mcp          # score how well the MCP server's find/describe pick the right export
npm run bench             # run the benchmarks in bench/ (vitest bench)
```

Run a single test file:

```bash
npx vitest run src/combinators/map.test.ts
```

## Architecture

ESM-only TypeScript parser combinator library. Five entry points, built together so that code shared between them is emitted once as a common chunk rather than inlined into each:

| Entry                | Path                         | Purpose                                                                                         |
| -------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `unitas`             | `src/index.ts` → `src/core/` | Core types: `Parser<T>`, `Result<T>`, `success`/`failure`, `run`/`parse`, `grammar`, `lazy`, `memoize` |
| `unitas/terminals`   | `src/terminals/`             | Factory functions that match input directly (`char`, `regex`, `string`, `satisfy`, …)           |
| `unitas/primitives`  | `src/primitives/`            | Pre-built parser instances (`digit`, `letters`, `whitespace`, …)                                |
| `unitas/combinators` | `src/combinators/`           | Higher-order parsers that compose other parsers (`map`, `choice`, `sequence`, `many`, …)        |
| `unitas/utils`       | `src/utils/`                 | Array/function helpers used in map callbacks (`pick`, `join`, `pipe`, …)                        |

### The docs site (`site/`)

`site/` is the Nuxt documentation site, a separate package with its own `package.json`, lockfile, `node_modules`, lint and format config. It depends on the library through `"unitas": "file:.."`, so build the library (`npm run build`) before running it. Never add site dependencies or scripts to the root `package.json`, and keep library tooling (vitest, oxlint, oxfmt, tsconfig) out of `site/`.

The production image lives in `site/` too (`Dockerfile`, `Dockerfile.dockerignore`, `docker-compose.yml`, `sws.toml`): it builds the library, prerenders the site and serves it with static-web-server on port 3000. Run `docker compose up -d --build` from `site/`; the build context is the repo root.

### Core types (`src/core/`)

```typescript
type Parser<T> = (input: string, index?: number, ctx?: Context) => Result<T>;
type Result<T> = Success<T> | Failure;
type Success<T> = { ok: true; value: T; index: number };
type Failure = { ok: false; index: number; expected: readonly string[] };
type Context = { furthest: number; expected: readonly string[] };
```

Parsers read `input` from an offset and never slice it, so a position stays meaningful all the way up to the error message.

`ctx` is the parse context, created per `run`/`parse`. Failures record themselves into it via `failure(ctx, …)`, and because it only moves forward, backtracking cannot lose what a discarded branch expected — that is what lets an error point at the furthest position reached rather than wherever parsing stopped. **Any parser you call must be passed `ctx`**; omitting it still parses correctly but silently degrades the error message. `src/core/propagation.test.ts` checks every call site for this.

`not` and `label` deliberately run their inner parser against an isolated context, since they suppress the failure rather than report it.

`grammar` enables mutual recursion — rules receive a proxy object `p` so they can reference sibling rules by name without forward declarations, and a left-recursive rule is reported by name instead of overflowing the stack. `lazy` defers evaluation for self-referential parsers.

### File conventions

- Every combinator/terminal/primitive lives in its own file: `src/combinators/map.ts`
- Co-located test: `src/combinators/map.test.ts`
- `index.ts` in each module is generated — run `npm run generate:index` after adding or removing files; do not edit manually
- JSDoc `@example` blocks in source files are the source of truth for the docs and `test/examples.test.ts`
- `README.md` is generated from `doc/README.template.md` — a landing page (pitch, quick start, intent-based cheat sheet, one-line API index)
- `doc/api/{core,terminals,primitives,combinators,utils}.md` are generated from `doc/api.template.md` — the full per-export reference; the whole directory is wiped and rewritten on every run
- `mcp/catalog.json` is generated by `generate:readme` too: the exports, the cheat-sheet rows and their sources, which the MCP server in `mcp/server.mjs` answers from (src/ is not published)
- Neither `README.md`, `doc/api/` nor `mcp/catalog.json` is edited by hand; hand-written prose belongs in the two templates in `doc/`

### Adding a new combinator

1. Create `src/combinators/myThing.ts` + `src/combinators/myThing.test.ts`
2. Run `npm run generate:index` to update `src/combinators/index.ts`
3. Add JSDoc `@example` block — run `npm run generate:readme` and `npm run test:extract` to keep the docs and examples test in sync
4. Add the new name to the "Which function do I need?" cheat sheet in `doc/README.template.md` — that table is hand-written, and `generate:readme` warns about any export missing from it

### Test structure

- `src/**/*.test.ts` — unit tests co-located with source (vitest, typecheck enabled)
- `test/examples.test.ts` — generated from README examples, do not edit by hand
- `src/core/propagation.test.ts` — guards that every parser call site forwards `ctx`; covers new files automatically

### Benchmarks (`bench/`)

`bench/*.bench.ts` run with `vitest bench`, separate from `npm test`, and import from `src/`, so no build is needed. Real grammars (JSON, arithmetic, CSV) run at ~100 B, 10 KB and 1 MB from seeded inputs; `micro.bench.ts` compares single combinators, `failure.bench.ts` the cost of `ctx` and error reporting.

Every case asserts its result before it is timed, so a parser that fails early cannot show up as fast — keep that guard when adding one.

Compare a change against master (results are machine-specific, `bench/*.json` is gitignored):

```bash
npm run bench -- --outputJson bench/baseline.json   # on master
npm run bench -- --compare bench/baseline.json      # on your branch
```

Run-to-run noise reaches ~1.4× on the smallest cases; trust only large differences. `tsconfig.json` covers `src/` only, so the bench files are not typechecked by any script.
