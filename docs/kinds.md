---
title: Kinds of IDs
description: "TypeIDs, hex, bare UUIDs, IDs of somebody else and numbers: what each looks like, and what it can do."
---

# Kinds of IDs

```ts
// src/ids.ts
import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    user: "usr",
    team: "tm",
    note: hex("note"),
    device: uuid(),
    customer: foreign("cus_"),
    invoice: number(),
  },
});
```

| Declared as       | Looks like                              | For                                                                    |
| ----------------- | --------------------------------------- | ---------------------------------------------------------------------- |
| `"usr"`           | `usr_01h2xcejqtf2nbrexx3vqjhp41`        | everything new. It is a [TypeID](https://github.com/jetify-com/typeid) |
| `hex("note")`     | `note_0188bac74afa78aabc3bbd1eef28d881` | [a table that has them already](./renaming.md), of version 7           |
| `uuid()`          | `0188bac7-4afa-78aa-bc3b-bd1eef28d881`  | a table with bare UUIDs, of any version                                |
| `foreign("cus_")` | `cus_Nf12`                              | IDs that a service makes, such as Stripe                               |
| `number()`        | `42`                                    | IDs that a database counts                                             |

## What each can do

|                          | `"usr"`, `hex()` | `uuid()` | `foreign()`, `number()` |
| ------------------------ | ---------------- | -------- | ----------------------- |
| `parse`, `is`, `keys`    | yes              | yes      | yes                     |
| `create`, `uuid`, `from` | yes              | yes      | no                      |
| `at`, `since`            | yes              | no       | no                      |
| found by `ids.which`     | yes              | no       | `foreign()` is          |

What a kind cannot do is not there, so it does not compile. A `uuid()` may hold one of version 4, and that has no time in it.

## When it was made

```ts
import { ids } from "src/ids";

const user = ids.user.parse("usr_01h2xcejqtf2nbrexx3vqjhp41");

if (user.status === "ok") {
  ids.user.at(user.id).toISOString(); // "2023-06-14T16:40:03.066Z"
  ids.user.uuid(user.id); // "0188bac7-4afa-78aa-bc3b-bd1eef28d881"
}

ids.user.from("0188bac7-4afa-78aa-bc3b-bd1eef28d881"); // { status: "ok", id: "usr_01h2xcejqtf2nbrexx3vqjhp41" }
```

`since` is the lowest ID that a moment can have. So a range of time needs no column of its own: `id >= since(monday) and id < since(tuesday)`. It belongs to nobody, so never keep it.

```ts
import { ids } from "src/ids";

const monday = new Date("2026-12-28T00:00:00Z");

ids.user.create() > ids.user.since(monday);
```

The time in an ID is the time of the machine that made it. After a clock that went back, an ID may lie a little ahead of its time, because it has to be greater than the one before.

## They sort

Within one process, a later ID is always greater, also when thousands come from one millisecond. Between two machines the clock decides, so two IDs of one moment may lie either way.

Sort them as text: `<` in JavaScript, and `ORDER BY id` in a database. The prefix comes first there. So IDs of one kind are in the order of time, and a list of several kinds has one kind behind the other. What `ids.folder.uuid(id)` gives is in the order of time across all of them.

**Look at the language of your database.** Most sort an ID by its signs, also in English, German, French and Spanish. But Czech puts `ch` behind `h`, Danish and Norwegian put `aa` at the end, Estonian moves the `z` and Lithuanian the `y`, and there are some 20 more. There an ID stands in the wrong place, and a range from `since` misses rows. The same is true of `localeCompare`. SQLite and D1 compare the signs, and in Postgres you say so for the column:

```sql
ALTER TABLE folders ALTER COLUMN id TYPE text COLLATE "C";
```

## One of many kinds

```ts
import { ids } from "src/ids";

ids.which("usr_01h2xcejqtf2nbrexx3vqjhp41"); // { status: "ok", kind: "user", id: "usr_01h2xcejqtf2nbrexx3vqjhp41" }
ids.which("cus_Nf12"); // { status: "ok", kind: "customer", id: "cus_Nf12" }
ids.which("something"); // { status: "invalid" }
```

The answer is a union by `kind`. So a `match` with `.exhaustive()` stops compiling when somebody adds a kind and forgets this place:

```ts
import { match } from "ts-pattern";
import { ids } from "src/ids";

export const describe = (value: unknown) =>
  match(ids.which(value))
    .with({ status: "invalid" }, () => "nothing that we know")
    .with({ kind: "user" }, ({ id }) => `a person, since ${ids.user.at(id)}`)
    .with({ kind: "team" }, ({ id }) => `a team, since ${ids.team.at(id)}`)
    .with({ kind: "note" }, () => "a note")
    .with({ kind: "customer" }, () => "somebody who pays")
    .exhaustive();
```

A `uuid()` and a `number()` have no prefix, so nobody can tell which one it is, and they are not in the answer.

## One of a few

An owner is a person or a team. `either` checks for both like a kind, and it is a schema, too:

```ts
import type { Id } from "@priemskiyyy/mint";
import { ids } from "src/ids";

const owner = ids.either("user", "team");

const transfer = (to: Id<"team"> | Id<"user">) => to;

const found = owner.parse("tm_01h2xcejqtf2nbrexx3vqjhp41");

if (found.status === "ok") {
  transfer(found.id); // "tm_01h2xcejqtf2nbrexx3vqjhp41"
}
```

## As keys

`Object.keys` gives strings, and the type is gone. `keys` keeps it, and leaves out whatever is no such ID:

```ts
import { ids } from "src/ids";

ids.user.keys({ usr_01h2xcejqtf2nbrexx3vqjhp41: "Ada", total: 1 }); // ["usr_01h2xcejqtf2nbrexx3vqjhp41"]
```

## Number

A `number()` takes a whole number from 0, and the text of it, because an address has only text. The number comes out:

```ts
import { ids } from "src/ids";

ids.invoice.parse("42"); // { status: "ok", id: 42 }
ids.invoice.parse("042"); // { status: "invalid", because: "not a number" }
ids.invoice.parse(4.5); // { status: "invalid", because: "broken" }
```

## IDs of somebody else

`foreign("cus_")` only looks at the beginning, and takes up to 255 signs that one can see. The service may change the rest at any time. Write the beginning exactly as it is, with its own `_` or `-`.
