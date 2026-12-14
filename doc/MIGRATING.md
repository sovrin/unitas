# Migrating

## From 0.2.x to 0.3.0

`0.3.0` changes how a parser reports where it got to. Parsers now take an offset into the input instead of receiving a sliced suffix, which is what makes line/column error reporting possible.

**If you only compose the built-in parsers, nothing changes.** `run`, `grammar`, `map`, `choice` and everything built on them behave the same, and both new arguments are optional, so `myParser('input')` still works.

Two things do change for everyone:

```typescript
// reading a result
result.remaining; // 0.2.x
input.slice(result.index); // 0.3.0 — or just use result.index

// a failed run
run(p, 'bad'); // 0.2.x: Error: Parsing failed: Unexpected error
run(p, 'bad'); // 0.3.0: ParseError, with .line, .column and .expected
```

If you write parsers by hand, the shape changed:

```typescript
// 0.2.x
create<string>((input) => {
    if (input.startsWith('hello')) {
        return success('hello', input.slice(5));
    }

    return failure('expected "hello"');
});

// 0.3.0
create<string>((input, index = 0, ctx) => {
    if (input.startsWith('hello', index)) {
        return success('hello', index + 5);
    }

    return failure(ctx, index, '"hello"');
});
```

The rest, in full:

| 0.2.x                                         | 0.3.0                                                             |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `Parser<T> = (input) => Result<T>`            | `Parser<T> = (input, index?, ctx?) => Result<T>`                  |
| `success(value, remaining)`                   | `success(value, index)`                                           |
| `failure()` / `failure(message)`              | `failure(ctx, index, ...expected)`                                |
| `{ ok: true, value, remaining }`              | `{ ok: true, value, index }`                                      |
| `{ ok: false, error?: string }`               | `{ ok: false, index, expected }`                                  |
| `match`'s `failure: (error) => …`             | `failure: (index, expected) => …`                                 |
| `position` → remaining length                 | `position` → offset from the start                                |
| `label(p, 'x')` → `'expected x'`              | `label(p, 'x')` → `expected: ['x']`, only when nothing consumed   |
| `regex(/^\w+/)`                               | same, but sticky; a leading `^` is stripped unless multiline      |
| `oneOf` → first listed match wins             | longest match wins, whatever the order                            |
| `literal`: `[a-zA-Z0-9_-]+`                   | `slug`: hyphens only between characters, letters of any script    |
| `unless(true, p)` → succeeds with `null`      | fails; for the old behaviour use `optional(guard(!condition, p))` |
| `chainLeft`/`chainRight` with no term → fails | succeeds with `null`                                              |
| `attempt(p)`                                  | `p`: backtracking is already free                                 |
| `forward(result)`                             | `result`                                                          |

New in this release: `parse` (non-throwing), `ParseError`, `locate`, `format`, `operators` (expression parsing from a precedence table), `trace` (debug logging), `caseless`, `permutation`, `optionalPermutation`, `spanned`, `refine`, `term`, `groups`, `namedGroups`, `abbreviation`, and `context`/`record` for hand-written parsers. `memoize` is now keyed by offset rather than by the remaining input, so its cache entries are cheap and are dropped when a different input is parsed. Left-recursive `grammar` rules now throw a named error instead of overflowing the stack.
