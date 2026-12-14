---
name: unitas-docs
description: House rules for the JSDoc descriptions and examples of unitas exports, plus a checker that flags the ones breaking them. Use whenever you add or rename an export in src/, write or edit a JSDoc block there, or are asked to review, check, tidy or make consistent the library's descriptions, API docs, README index or the text the MCP server's find tool searches, even if the request only says "docs" or "descriptions".
---

# unitas export descriptions

Every export's JSDoc block in `src/` is the one source for the README index, `doc/api/*.md`, the examples test and `mcp/catalog.json`, which the MCP server searches. One description is read in four places, so it has to work alone, at a glance, and sound like its neighbours.

## The rules

**1. The first sentence is the summary.** The README index and the MCP results show only that sentence, so it must say what the export does on its own. Keep it under 90 characters. Start the next sentence with a capital letter, never a backtick: the generator only splits there, so `` `run` makes one`` would merge into the summary.

**2. Imperative voice, always.** Start with the verb a caller would use: "Parse one or more digits…", "Run a parser…", "Fold zero or more occurrences…". Never third person ("Parses", "Creates") and never a fragment ("Zero or more occurrences", "A parser that…", "Parser that…"). The one exception is a class or type, which gets a noun phrase: "The error `run` throws…".

**3. Say what comes back when it is not the matched text.** "…and return them as a number", "…and return `null`", "…keeping both in the result". If the value is just the matched string, say nothing.

**4. Say how it fails only when that is surprising.** "Never fails." / "Fails without consuming input." Leave it out when it fails the ordinary way.

**5. At most two more sentences, and only for a trap.** Add a sentence when a user would otherwise get it wrong: an edge case, a difference from a similar export, a reason to pick it. No internals, no history, no restating the example.

**6. Pairs read as pairs.** Variants share the base's sentence with one word changed: `many` "zero or more" / `many1` "one or more"; `chainLeft` / `chainLeft1`; `fold` / `fold1`. Counts are always written "zero or more", "one or more", "at least n", "at most n", "exactly n".

**7. Plain, precise words.** Name other exports and literal input in backticks (`` `lexeme` ``, `` `1-2-3` ``). Write "character", not "char"; "input", not "string" when it is the input. No em or en dashes: use a colon, a comma or a new sentence. American spelling.

**8. Examples prove the description.** The first `@example` line shows the common case. If the description promises an edge case or a failure, a line shows it. Each line is `call // result`, exactly as the examples test runs it.

## Before and after

```
Zero or more occurrences (never fails).
→ Parse zero or more occurrences of a parser. Never fails.

Creates a fresh context. `run` and `parse` make one per call.
→ Create a fresh parse context. `run` and `parse` make one per call.

Parse first character that exists in string (like charOf but for a string).
→ (read the source first: say what it actually does differently from `charOf`)
```

When a description is vague, read the export's source before rewriting it. A short sentence that is wrong is worse than a long one that is right.

## Workflow

1. Edit the JSDoc in `src/<module>/<name>.ts`. Never edit `README.md`, `doc/api/` or `mcp/catalog.json`: they are generated.
2. `npm run generate:readme` to rebuild the catalog and docs.
3. `node .claude/skills/unitas-docs/scripts/check.mjs` to list the exports that still break a mechanical rule (voice, length, dashes, pairs, sentence count). Rules 3, 4, 5 and 8 need judgement: read each description against them yourself.
4. If an example changed: `npm run test:extract`, then `npm test`.
5. `npm run eval:mcp` before and after. The descriptions are what the MCP `find` tool matches against, so keep the words people search for (a sum, a default value, ignore the value). A drop in the score means a rewrite lost one: put the word back.
