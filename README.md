# Mint

**IDs that cannot be mixed up.** One declaration gives each kind of ID its type, its maker, its check, its schema, its route parameter and its column.

> This is the first version. It agrees with every example of the TypeID specification, and its borders and its SQL were run against a real PostgreSQL, a real D1, Hono, Effect and Zod. It answers the same on an iPhone and on an Android phone. [What was checked, and what was not](docs/verification.md).

The ID of a folder and the ID of a user are both a `string`. So this compiles, and somebody loses a folder:

```ts
declare const share: (folder: string, user: string) => void;
declare const folder: { id: string };
declare const user: { id: string };

share(user.id, folder.id); // the wrong way round
```

With Mint it does not compile. A wrong ID from outside is refused at the door, and whoever sees `fol_01h2xcejqtf2nbrexx3vqjhp41` in a log knows what it is.

Once it is published:

```sh
pnpm add @priemskiyyy/mint
```

```ts
// src/ids.ts
import { foreign, mint, number } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    user: "usr",
    folder: "fol",
    customer: foreign("cus_"), // Stripe makes these, and we only check them
    invoice: number(), // the database counts these
  },
});
```

```ts
import { ids } from "src/ids";

const { folder } = ids;

folder.is(folder.create()); // true

folder.parse("fol_01h2xcejqtf2nbrexx3vqjhp41"); // { status: "ok", id: "fol_01h2xcejqtf2nbrexx3vqjhp41" }
folder.parse("usr_01h2xcejqtf2nbrexx3vqjhp41"); // { status: "invalid", because: "another kind" }
folder.parse("fol_1"); // { status: "invalid", because: "broken" }

ids.which("cus_Nf12"); // { status: "ok", kind: "customer", id: "cus_Nf12" }
ids.invoice.parse("42"); // { status: "ok", id: 42 }
```

```ts expect-error=TS2345
import type { Id } from "@priemskiyyy/mint";
import { ids } from "src/ids";

const open = (folder: Id<"folder">) => folder;

open(ids.folder.create());
open(ids.user.create()); // this is the one that does not compile
```

- **An ID is a plain string**, or a number. JSON, a text column and a log take it as it is.
- **A wrong ID is an answer and never a throw.** `because` says `"another kind"`, `"broken"`, `"not a string"` or `"not a number"`.
- **IDs sort by when they were made**, also many from one millisecond, and also after a clock went back. You need no `createdAt` to sort a list.
- **One ID has one spelling.** Capitals, a blank at the end and a UUID in place of the ID are refused.
- **The JSON Schema says the same as the code**, because a test asks both.

**An ID is not a secret.** Whoever has one can read when it was made. For a link that gives access, use a token.

## At the borders

```ts
import { param } from "@priemskiyyy/mint-hono";
import { zod } from "@priemskiyyy/mint-zod";
import { column, key } from "@priemskiyyy/mint-drizzle/postgres";
import { pgTable, text } from "drizzle-orm/pg-core";
import { Hono } from "hono";
import { z } from "zod";
import { ids } from "src/ids";

// A wrong ID in the address is a 404.
export const app = new Hono().get(
  "/folders/:folder",
  param("folder", ids.folder),
  (context) => context.json(context.req.valid("param")),
);

export const Input = z.object({ folder: zod(ids.folder) });

// An insert without an ID gets one, and the ID of another kind does not compile.
export const folders = pgTable("folders", {
  id: key(ids.folder),
  parent: column(ids.folder),
  name: text().notNull(),
});
```

Every kind is a [Standard Schema](https://standardschema.dev) too, so a form, a router or an RPC library that takes one takes `ids.folder`.

## A kind gets another prefix

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { member: { prefix: "mbr", was: ["usr"] } } });

ids.member.parse("usr_01h2xcejqtf2nbrexx3vqjhp41"); // { status: "ok", id: "mbr_01h2xcejqtf2nbrexx3vqjhp41" }
```

Old links and old phones go on working, and what comes out is the new one. Most of the time a prefix is better left as it is. The name in the code, `member`, can change at any time and costs nothing.

`mint check` runs in your CI and stops when a prefix is gone that rows still have. `mint rename usr mbr` prints the SQL that moves them, with their foreign keys.

## Ask your own code

```ts
// src/open.test.ts
import { attack } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";
import { expect, test } from "vitest";

const open = (id: unknown) => typeof id === "string" && id.startsWith("fol_");

test("a careless check", async () => {
  const problems = await attack({ ids, kind: "folder", takes: open });

  expect(problems).toHaveLength(14);
  expect(problems).toContain("it takes an id that is cut off");
});
```

A check that is good gets `[]`. `attack` sends what really arrives: an ID of every other kind, one in capitals, one that is cut off, a list with an ID in it. Your code does not have to use Mint for that.

## Packages

| Package                                         | What it is                                                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/mint`](packages/core)            | `mint` and the kinds. It depends on nothing. `/testing` has `attack`, `stress`, `fuzz` and `createTestMint` |
| [`@priemskiyyy/mint-hono`](packages/hono)       | `param`, `query` and `header`                                                                               |
| [`@priemskiyyy/mint-effect`](packages/effect)   | schemas, an error with a tag, and a service that makes IDs                                                  |
| [`@priemskiyyy/mint-zod`](packages/zod)         | an ID as a schema of Zod                                                                                    |
| [`@priemskiyyy/mint-drizzle`](packages/drizzle) | columns and primary keys for PostgreSQL and SQLite                                                          |
| [`@priemskiyyy/mint-cli`](packages/cli)         | the command `mint`: `explain`, `scan`, `check`, `rename`, `attack`, `stress` and `create`                   |
| [`@priemskiyyy/mint-eslint`](packages/eslint)   | three rules for what the types cannot see                                                                   |

Coding agents find a skill in the core: [IDs](packages/core/skills/ids/SKILL.md).

## Documentation

- [What Mint is](docs/index.md) and [how to start](docs/getting-started.md)
- [Kinds of IDs](docs/kinds.md), and what each can do
- [IDs you have already](docs/renaming.md): a table with other ones, and another prefix
- [Schemas](docs/schemas.md) with Zod and without, [Hono](docs/hono.md), [Effect](docs/effect.md) and [Drizzle](docs/drizzle.md)
- [Testing](docs/testing.md), [the command](docs/command-line.md) and [the rules for ESLint](docs/eslint.md)
- [Inside a library](docs/libraries.md), with nothing to install
- [Troubleshooting](docs/troubleshooting.md), with every message
- [What was checked](docs/verification.md), and what nobody has tried yet

MIT
