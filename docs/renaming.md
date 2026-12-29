---
title: IDs you have already
description: "Take over a table with other IDs, give a kind another prefix, and what the SQL does not reach."
---

# IDs you have already

## A table with other IDs

You need no migration to begin. Declare what is in the table:

| In your rows                            | Declare it as     |
| --------------------------------------- | ----------------- |
| `usr_` and 32 hex signs, the 13th a `7` | `hex("usr")`      |
| `usr_` and 32 hex signs, the 13th a `4` | `foreign("usr_")` |
| a bare UUID, of any version             | `uuid()`          |
| 1, 2, 3                                 | `number()`        |
| something that another service made     | `foreign("cus_")` |

**The 13th sign is the version of the UUID.** With a `7` there is a time in it. Then `hex("usr")` reads the old IDs and makes new ones that look the same and sort behind them.

With a `4` somebody took `randomUUID()` and cut out the dashes. There is no time in it, so it is no `hex()`. `foreign("usr_")` reads every one of them as it is, with a type of its own, and what makes them today goes on making them. But it only looks at the beginning, so it also takes one that was cut off.

```ts
import { hex, mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { user: hex("usr") } });

ids.user.parse("usr_0188bac74afa78aabc3bbd1eef28d881"); // { status: "ok", id: "usr_0188bac74afa78aabc3bbd1eef28d881" }
ids.user.parse("usr_9f8b7c6d5e4f4a3b8c2d1e0f9a8b7c6d"); // { status: "invalid", because: "broken" }
```

Before you trust the declaration, ask it about every ID that you have. One that it refuses would be a person who cannot log in:

```ts
import { ids } from "src/ids";

/** Give it the IDs of the whole table. Empty is what you want. */
export const listRefused = (rows: { id: string }[]) =>
  rows.flatMap(({ id }) =>
    ids.user.parse(id).status === "invalid" ? [id] : [],
  );
```

```ts
// src/ids.ts
import { hex, mint } from "@priemskiyyy/mint";

export const ids = mint({ kinds: { user: hex("usr") } });
```

## Another prefix

**A prefix is best left alone.** Mostly developers see it, and they get used to an old name. It is in links, in logs, in support tickets and at other services. The name in your code costs nothing: `kinds: { member: "usr" }` is fine, and nobody outside sees it.

When it has to change, say what it was:

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { member: { prefix: "mbr", was: ["usr"] } } });

ids.member.parse("usr_01h2xcejqtf2nbrexx3vqjhp41"); // { status: "ok", id: "mbr_01h2xcejqtf2nbrexx3vqjhp41" }
ids.member.is("usr_01h2xcejqtf2nbrexx3vqjhp41"); // false
```

Old links and old phones go on working, because `parse` reads the old spelling and gives the new one. **The rows do not.** `parse` gives `mbr_`, the row has `usr_`, and no row is found. So the rows have to move at the same time:

1. `pnpm exec mint check`, while the code still has the old prefix. It writes `mint.lock.json`, when there is none yet.
2. Write `was` in `src/ids.ts`, and run `mint check` again. Now it says when something got lost.
3. Print the SQL, and read it:

   ```sh
   pnpm exec mint rename usr mbr --schema src/db/schema.ts > move.sql
   ```

4. Try it on a copy of the database, as the owner of the tables. Count the old and the new prefix in every column, before and after.
5. **Stop the app, run it, release.** In between, the new code finds no old rows, and the old code reads no new ones. Nothing helps against that but a short break, also for those who only read.

Everything in the SQL happens, or nothing. When it stops with an error, the old code can start again. Foreign keys are compared at the end. [What it does exactly](./command-line.md).

**The way back** is the same: stop the app, run what `pnpm exec mint rename mbr usr --schema src/db/schema.ts` prints, and only then release. Print it before you begin and with the new code, because the old one does not know `mbr`. There are two that you can release:

- **The old code.** It finds every row again, but refuses a link with `mbr_` that got out in the meantime.
- **The new code with the line turned round,** `{ prefix: "usr", was: ["mbr"] }`, and one more `mint check`. It reads both.

Leave `was` where it is. It costs nothing, and somebody still has an old link. To another look it goes the same way: from `hex("usr")` to `{ prefix: "usr", was: [hex("usr")] }`, with `mint rename usr usr`.

### What the SQL does not reach

- IDs inside of a `json` column, and in a text that somebody wrote
- names of files and folders in a storage, such as `avatars/usr_….png`
- caches, queues and jobs that wait. `parse` reads them, so read them through `parse`
- what is on a phone or in a browser
- analytics, logs and dashboards
- other services that know your people by their ID, such as RevenueCat, Stripe or a mail service

For the last two there is no way back to one ID for one person, so look at them first.

## A prefix that nobody loses

Somebody changes `"usr"` to `"mbr"` and forgets `was`. Every test is green, and no user can log in. `mint check` runs in your CI, compares with `mint.lock.json`, and stops there. [How it looks](./command-line.md).
