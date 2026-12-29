---
name: ids
description: "Use when code makes, reads, checks, stores or passes the ID of something in a project with `@priemskiyyy/mint`. Also when somebody writes `id: string`, `userId: string`, `crypto.randomUUID()`, `nanoid()`, `as Id<…>` or a regular expression for an ID, when an ID comes out of `JSON.parse`, an address or a row, when a new table or a new kind of thing is added, when a prefix changes, or when the wrong row was opened, changed or deleted. Not for a token, a password or a link that gives access: an ID is no secret."
metadata:
  purpose: "Teach that every ID has a kind, that one from outside goes through parse once, that a prefix is never changed without was and mint rename, and that attack runs over whatever takes an ID."
  type: core
  library: "@priemskiyyy/mint"
  library_version: "0.1.0"
sources:
  - src/types/Kind.ts
  - src/types/OwnKind.ts
  - src/types/TimedKind.ts
  - src/types/Ids.ts
  - src/utils/mint.ts
  - src/testing/attack.ts
  - src/testing/createTestMint.ts
  - priemskiyyy/mint:docs/getting-started.md
  - priemskiyyy/mint:docs/kinds.md
  - priemskiyyy/mint:docs/renaming.md
  - priemskiyyy/mint:docs/testing.md
requires: []
---

# IDs

**Every ID has a kind. Inside, the type says which. From outside, `parse` says it, once.**

## Rules

- **There is one `mint({ kinds })` in an app,** mostly in `src/ids.ts`. A new kind is a line there, and not a second `mint`.
- **Write `Id<"folder">`, never `string`,** in every parameter, type, row and prop that holds one. `import type { Id } from "@priemskiyyy/mint"` is enough.
- **What comes from outside goes through `parse` first:** `JSON.parse`, a body, an address, a storage, a message, a row that others write. Those are `any` or `string`, and an `any` fits everywhere without a word.
- **Never write `as Id<"folder">`.** Never check an ID with a regular expression or `startsWith`.
- **Handle both answers of `parse`:** `{ status: "ok", id }` and `{ status: "invalid", because }`. It never throws. Do not show `because` to a stranger, and never log the value.
- **Go on with `parsed.id` and not with the text that came in.** It may be an old spelling, and `parsed.id` is the new one.
- **An ID says nothing about rights.** Ask whether this person may see this folder, also when the ID is right.
- **Never change a prefix alone.** Old rows have the old one. See below.
- Sort by the ID, and not by a `createdAt`. `ids.folder.at(id)` is when it was made.
- In React Native, `mint` needs `random: Crypto.getRandomValues` of `expo-crypto`. Never `Math.random`.
- **Whatever takes an ID from outside runs through `attack`** in a test.

## A new kind

```ts
// src/ids.ts
import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    user: "usr", // usr_01h2xcejqtf2nbrexx3vqjhp41, for everything new
    folder: "fol",
    note: hex("note"), // note_ and 32 hex signs, in a table that has them already
    device: uuid(), // a bare UUID, of any version
    customer: foreign("cus_"), // another service makes these
    invoice: number(), // the database counts these
  },
});
```

A prefix is 1 to 63 letters from `a` to `z`. Write it without the `_` at the end, but `foreign("cus_")` exactly as the service writes it. Two kinds with one prefix do not compile, and the message says so.

`foreign()` and `number()` have no `create`, because somebody else makes those. `uuid()` has no `at`.

Then run `pnpm exec mint check`, when `@priemskiyyy/mint-cli` is installed. It writes the new kind into `mint.lock.json`, and that is committed together with it.

```ts
// src/pay.ts
import type { Id } from "@priemskiyyy/mint";

export const move = (folder: Id<"folder">, to: Id<"user">) => ({ folder, to });
```

Two IDs in a row can be swapped by hand, and then it does not compile. Better still, give them names: `move({ folder, to })`.

## From outside

```ts
import { ids } from "src/ids";

const readJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null; // `parse` of Mint never throws, but this one does
  }
};

export const readFolder = (text: string) => {
  const data = readJson(text);

  if (typeof data !== "object" || data === null || !("folder" in data)) {
    return null;
  }

  const folder = ids.folder.parse(data.folder);

  return folder.status === "ok" ? folder.id : null;
};
```

In a schema it is one word. A kind is a [Standard Schema](https://standardschema.dev) itself, and these are for the rest:

| Where                  | How                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Hono, the address      | `param("folder", ids.folder)`, and then `context.req.valid("param").folder`. A wrong one is a 404 |
| Hono, query and header | `query("by", ids.user)`, `query.optional("by", ids.user)`, `header("x-team", ids.team)`: a 400    |
| Zod                    | `z.object({ folder: zod(ids.folder) })`                                                           |
| Effect                 | `const { folder, Ids } = effect(ids)`, then `folder.schema`, `yield* folder.create`               |
| Drizzle                | `id: key(ids.folder)`, `folder: column(ids.folder).notNull().references(() => folders.id)`        |

They are in `@priemskiyyy/mint-hono`, `-zod`, `-effect`, and `-drizzle/postgres` or `-drizzle/sqlite`. With `key`, leave the ID out of the insert, and it makes one.

One of many kinds: `ids.which(value)` gives `{ status: "ok", kind, id }`, and `match` over `kind` with `.exhaustive()`. One of a few, such as an owner: `ids.either("user", "team")`, which works wherever a kind does.

The keys of a record: `ids.user.keys(record)`, because `Object.keys` gives strings.

## A table that has IDs already

Look at **all** rows and not at a few, because one of another version is easy to miss. Declare what is there. Do not migrate to begin.

- `usr_` and 32 hex signs: `hex("usr")`, when the 13th of them is a `7`. With a `4` they are random, and `hex` refuses them: take `foreign("usr_")`, and leave what makes them. `foreign` only looks at the beginning, so one that is cut off is right for it, too.
- Bare UUIDs: `uuid()`. Counted: `number()`.

Then ask `parse` about every ID of the table before it goes live. It has to refuse none.

## Another prefix

The name in the code, `kinds: { member: "usr" }`, is free to change. The prefix is in rows, links and other services, so it is best left alone. When it has to change:

1. `pnpm exec mint check`, before you change anything. Without a `mint.lock.json` it has nothing to compare with later.
2. `member: { prefix: "mbr", was: ["usr"] }`, and `mint check` once more. `parse` reads both now, and gives the new one. The rows still have the old one, so they have to move with it.
3. `pnpm exec mint rename usr mbr --schema src/db/schema.ts > move.sql` prints the SQL and runs nothing. Without Drizzle: `--column users.id --column folders.owner --database postgres`, also `sqlite` and `d1`. All of it happens or nothing, so put no transaction around it. With drizzle-kit it goes into an empty migration, `drizzle-kit generate --custom --name move`, and for SQLite it is `--database d1` there. **Name every column that holds one, also the foreign keys.**
4. Read it, and try it on a copy, as the owner of the tables. Count the old and the new prefix in every column, before and after. Then stop the app, run it, and release. When it stops with an error, nothing has changed, and the old code can start again. Stop reading, too: in between, the new code asks for `mbr_` where a row still has `usr_`, and the old code refuses `mbr_`. Never run it on a real database without being told to.
5. The way back goes in the same order: stop the app, run the SQL of `mint rename mbr usr`, and only then release. Print that SQL before you begin, with the new code: the old one does not know `mbr`. The old code refuses every link with `mbr_` that got out in the meantime. The new code with `{ prefix: "usr", was: ["mbr"] }` reads them, after one more `mint check`.
6. Leave `was` where it is.

From `hex("usr")` to the short form it is `{ prefix: "usr", was: [hex("usr")] }` and `mint rename usr usr`.

The SQL does not reach IDs in JSON columns, names of files, caches, analytics and other services. Say so to whoever asked.

Write `pnpm exec mint`, never `npx mint`: that is another package.

## Test it

```ts
// src/app.test.ts
import { param } from "@priemskiyyy/mint-hono";
import { attack } from "@priemskiyyy/mint/testing";
import { Hono } from "hono";
import { ids } from "src/ids";
import { expect, test } from "vitest";

const app = new Hono().get(
  "/folders/:folder",
  param("folder", ids.folder),
  (context) => context.json(context.req.valid("param")),
);

test("no wrong ID gets through", async () => {
  const problems = await attack({
    ids,
    kind: "folder",
    onlyText: true, // an address has nothing but text
    takes: async (folder) => {
      const path = `/folders/${encodeURIComponent(`${folder}`)}`;

      return (await app.request(path)).status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

Take `onlyText` for JSON as well, and write the tests for a list, a number and `null` yourself: `JSON.stringify` makes a right text of a `String` object.

**`takes` gets the ID of another kind, too, and one that is right.** When the route answers 404 for a folder that is not in the database, the right one looks refused. So ask whether the check let it through: spy on what stands behind it, or let the test find every folder.

`createTestMint(ids)` has the same kinds with IDs that are the same on every run: `test.folder.make(1)` for a fixture, `test.folder.create()` for the next one. Never write an ID by hand into a test. One in an old spelling comes from a second mint: `createTestMint(mint({ kinds: { member: "usr" } })).member.make(1)` has the same UUID as `test.member.make(1)`, behind the old prefix.

That two kinds cannot be swapped is a test as well, in a file that `tsc` reads: `// @ts-expect-error` above `move(user, folder)`.

## Common mistakes

- **`Argument of type 'string' is not assignable to 'Id<"folder">'`.** Do not cast. Look where the text comes from. Inside of the app, somebody wrote `string` on the way, so repair the type there. From outside, `parse`.
- **`Type '"user"' is not assignable to type '"folder"'`.** Two are swapped, or the function has the wrong type. Look at which of the two is right before you change one.
- **The bug where the wrong thing was opened.** Look for a function with `id: string`, or for an `any` before it. Give the parameter its kind, and the compiler shows the caller that was wrong.
- **`data.folder.id` of a `response.json()` compiles.** It is an `any`. That proves nothing.
- **`if (ids.folder.is(data.id)) open(data.id)`** proves nothing about the second `data.id` when `data` is an `any`. Take `const { id } = data` first.
- **`parse` is fine and the row is not found.** The kind has a `was`, and the rows did not move yet.
- **`MintError` with `"no random"`.** React Native, and `random` is missing.
- **`z.string()` or `text()` for an ID.** They take everything. `zod(ids.folder)` and `column(ids.folder)`.
