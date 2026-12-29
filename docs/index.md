---
title: What Mint is
description: "IDs that cannot be mixed up: one declaration gives each kind its type, its maker, its check, its schema, its route parameter and its column."
---

# What Mint is

**IDs that cannot be mixed up.** One declaration gives each kind of ID its type, its maker, its check, its schema, its route parameter and its column.

> This is the first version. It answers the same on an iPhone and on an Android phone. [What was checked](./verification.md).

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { user: "usr", folder: "fol" } });

const id = "fol_01h2xcejqtf2nbrexx3vqjhp41";

ids.folder.is(ids.folder.create()); // true
ids.folder.is(id); // true
ids.user.parse(id); // { status: "invalid", because: "another kind" }
```

And the wrong way round does not compile:

```ts expect-error=TS2345
import { mint } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";

const ids = mint({ kinds: { user: "usr", folder: "fol" } });

const share = (folder: Id<"folder">, user: Id<"user">) => {};

share(ids.user.create(), ids.folder.create());
```

## When you need it

| You want                                           | Ask                                                            |
| -------------------------------------------------- | -------------------------------------------------------------- |
| A new ID                                           | [`ids.folder.create()`](./kinds.md)                            |
| To know whether a value from outside is a good one | [`ids.folder.parse(value)`](./getting-started.md#from-outside) |
| To know which kind an ID is                        | [`ids.which(value)`](./kinds.md#one-of-many-kinds)             |
| A route that no wrong ID gets through              | [`param("folder", ids.folder)`](./hono.md)                     |
| A schema for a form, an RPC or a model             | [`ids.folder` itself, or `zod(ids.folder)`](./schemas.md)      |
| A column that takes no other kind                  | [`column(ids.folder)`](./drizzle.md)                           |
| Another prefix, while rows with the old one exist  | [`was`, and `mint rename`](./renaming.md)                      |
| To know whether your own code takes a wrong ID     | [`attack(…)`](./testing.md)                                    |

## When you do not

- **A secret.** An ID says when it was made, and part of it can be guessed. For a link that gives access, use a token.
- **A moment that nobody may know.** Whoever has an ID can read when it was made. When that matters, declare the kind as `uuid()` and make a UUID of version 4 yourself, or keep the ID to yourself.
- **A code that people read out,** such as the number of a booking. 26 signs are too many.

## What it promises

1. What `create` gives, `parse` takes, and so does everything built on it.
2. An ID of one kind never passes for another. Only the compiler can tell two kinds of `uuid()` apart, or two of `number()`, because nothing in such an ID says what it is.
3. An ID is greater than every one of its kind that the same process made before, also within one millisecond and after a clock that went back. The UUIDs inside grow like that across all kinds.
4. An ID has one spelling. Capitals, a blank and a UUID in place of the ID are refused.
5. A wrong ID is an answer and never a throw.
6. The JSON Schema says the same as `parse`.
7. A renamed kind reads its old IDs, and only gives new ones.
8. Without good random numbers there is an error, and never `Math.random`.

The examples of the TypeID specification say what is right in the tests, and never Mint. [How that is done](./verification.md).
