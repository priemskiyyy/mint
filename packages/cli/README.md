# @priemskiyyy/mint-cli

<!-- #region page -->

The `mint` command. It says what an ID is, watches over your prefixes, writes the SQL for a renamed one, and attacks your own checks.

> Not published yet.

```sh
pnpm add -D @priemskiyyy/mint @priemskiyyy/mint-cli
```

Write `pnpm exec mint`, and never `npx mint`. Where this package is not installed, npx would fetch the one that is called `mint` on npm, and that belongs to somebody else.

```text
$ pnpm exec mint explain usr_01h2xcejqtf2nbrexx3vqjhp41

usr_01h2xcejqtf2nbrexx3vqjhp41

  kind  user
  now   mbr_01h2xcejqtf2nbrexx3vqjhp41
  made  2023-06-14T16:40:03.066Z
  uuid  0188bac7-4afa-78aa-bc3b-bd1eef28d881
  form  a TypeID
```

| Command                   | What it does                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `mint explain <id>`       | Which kind it is, when it was made and its UUID, or what is wrong with it                       |
| `mint scan <file>`        | Counts the IDs with a prefix in a log, and shows those that are cut off. `-` is a pipe          |
| `mint create <kind>`      | Makes an ID, or as many as `--runs` says                                                        |
| `mint check`              | Compares your kinds with `mint.lock.json`, so that no prefix gets lost while rows still have it |
| `mint rename <from> <to>` | Prints the SQL that moves the rows to another prefix or form. It never runs it                  |
| `mint attack <file>`      | Runs every attack that the file exports                                                         |
| `mint stress`             | Makes many IDs in several processes at once, and looks for two that are equal                   |

Your kinds are in `src/ids.ts` or `ids.ts`, or wherever `--ids` says. Node reads the TypeScript and only takes the types away, so there may be no `enum`, no `namespace` and no JSX in what this file imports. Imports that are written for a bundler are fine, also `src/…`.

`mint scan` sees what begins with a prefix of yours and has no letter, digit or `_` before it. A bare UUID and a number may be anything, so it leaves them out.

It exits with 0 when no problem was found, with 1 when there was one, and with 2 when it could not do it. `--json` answers for a program.

## A prefix that nobody loses

```text
$ pnpm exec mint check
Compared 4 kinds of src/ids.ts with mint.lock.json.

1 problem:

  user was written as "usr_" and 26 signs, and nothing reads that now. Rows with it still exist, so name it in `was`. When no such ID is left anywhere, take it out of mint.lock.json.
```

The first time it writes `mint.lock.json`, and that belongs into git. **Do that before you change a prefix.** Without the file there is nothing to compare with, and it says so. A new kind is fine, and so is another name for the same prefix: the file learns both by itself. In a CI it writes nothing, and says when the file is behind.

## Another prefix

```sh
pnpm exec mint rename usr mbr --schema src/db/schema.ts > move.sql
```

The columns come from the tables that you made with [`@priemskiyyy/mint-drizzle`](https://github.com/priemskiyyy/mint/tree/main/packages/drizzle). Without those, name each of them: `--column folders.owner --column users.id --database postgres`. There are three databases: `postgres`, `sqlite` and `d1`. `--column groups.members[]` is a list of IDs, as `text[]` in Postgres.

- It moves exactly the texts that `parse` takes, and leaves everything else as it is.
- It refuses a prefix that another kind has, also one in `was` or of a `foreign()`. Behind that nobody could tell the rows apart.
- It has to see your kinds. Without them it moves only IDs with 26 signs, and says so.
- It turns 32 hex signs into the short form and back, when the kind says that it was one: `mint rename usr usr`.
- All of it happens, or nothing. Foreign keys are compared at the end, and in Postgres they are as they were afterwards.
- It refuses to begin when a foreign key points to a column that is not in the list, or when `ON UPDATE SET NULL` would cut a link. In Postgres it also refuses a view and a part of a table, because the foreign keys of the whole table are not seen from there.
- In Postgres it locks the tables until it is done, and stops when a policy for rows hides some of them from you. So run it as the owner of the tables, and as a migration of its own: Postgres changes no table that has something else to compare in the same transaction.
- Running it twice does nothing more than once.
- With drizzle-kit, make an empty migration with `drizzle-kit generate --custom --name move` and put the SQL in there. For SQLite print it with `--database d1`, because drizzle-kit has a transaction of its own and takes no second one.
- With `casing: "snake_case"` in Drizzle, the tables do not know the names of their columns. Then leave `--schema` out, and name each column with `--column`.

It does not reach IDs inside of JSON, in names of files, in caches, or at other services that know your users by them. Between the SQL and the release, one of the two is wrong: the new code finds no old rows, and the old code reads no new ones. So stop the app, run it, and release.

## Attacks

```ts
// src/attacks.ts
import { mint } from "@priemskiyyy/mint";
import { attack } from "@priemskiyyy/mint/testing";

const ids = mint({ kinds: { folder: "fol", user: "usr" } });

export const open = () =>
  attack({
    ids,
    kind: "folder",
    takes: (value) => typeof value === "string" && value.startsWith("fol_"),
  });
```

```text
$ pnpm exec mint attack src/attacks.ts
Ran 1 attack: open.

14 problems:

  open: it takes an id that is cut off
  ...
```

<!-- #endregion page -->
