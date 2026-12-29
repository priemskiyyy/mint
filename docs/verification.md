---
title: What was checked
description: "What each check of Mint proves, what it does not, and what nobody has tried yet."
---

# What was checked

Mint agrees with every example of the TypeID specification. It ran in Node 22, 24 and 26, in Bun, in Chrome and in a Cloudflare Worker, and its SQL ran on a real PostgreSQL and on the D1 that Cloudflare ships for a computer of your own. It ran on Android with Hermes, too, but in an emulator. **Nobody has run it on a real phone.**

## TypeID is the judge

The list of right and wrong IDs is [the one of the specification](https://github.com/jetify-com/typeid/tree/main/spec), version 0.3.0, taken as it is. Mint has to write the 26 signs of every right one and to read them back, and to refuse every wrong one.

Two rules are stricter here, and both are on purpose. An ID always has a prefix, because without one nobody can see what it is. And the UUID inside has to be one of version 7, because the time is read out of it.

Where TypeID says nothing, somebody else is asked:

- **The JSON Schema** is asked by Ajv, and has to say the same as `parse` about each text.
- **The SQL of `mint rename`** is asked by the database. Thousands of right and nearly right IDs go through the SQL and through `parse`, and both have to move the same ones to the same place.
- **The order** is asked by a model that is one line of numbers. Every life of a process with up to three moves of its clock is played through, and then long ones by chance.
- **The random numbers** are not judged at all, only watched: whether they repeat, and whether each bit is set about half of the time. That finds a broken source and not a weak one.

## What each check proves

| Check                       | Command                | Proves                                                                                                                                                                     | Does not prove                          |
| --------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| The promises of Mint        | `pnpm test:coverage`   | Each promise as a law over random values, each border with real requests, the SQL on PostgreSQL and D1. Every line and every branch is reached                             | What a platform does that is not here   |
| Types                       | `pnpm test:contracts`  | Each wrong use is refused with the message on record, on TypeScript 6 and 7                                                                                                | An older one                            |
| Many kinds                  | `pnpm test:scale`      | 300 kinds do not slow the compiler down                                                                                                                                    | A slow computer                         |
| No `any`                    | `pnpm test:any`        | None of the names, types and answers is `any`                                                                                                                              |                                         |
| The oldest libraries        | `pnpm test:peers`      | Each border passes its tests with the oldest version that it promises, and with the newest                                                                                 | The versions between them               |
| The packages, installed     | `pnpm test:package`    | They install, compile on both, run, also the command and the rules, are as small as they say, and a library that has Mint inside needs none                                | A bundler other than tsdown and esbuild |
| Mistakes on purpose         | `pnpm test:mutation`   | Each planted mistake makes a test fail, and the test is green again without it                                                                                             | A mistake that nobody planted           |
| The rules of this workspace | `pnpm test:lint`       | Each rule for the code finds what it is there for                                                                                                                          |                                         |
| Everywhere                  | `pnpm test:everywhere` | Eleven questions in `workerd`, in Chrome and in the Node that runs it. With `NODES` and `BUN` also in others: Node 22, 24 and 26 and Bun 1.4 were asked like that, by hand | Safari and Firefox                      |
| A phone                     | `pnpm test:phone`      | The app of `examples/expo` compiles for iOS and Android, down to the bytecode of Hermes                                                                                    | That it runs. See [below](#phones)      |
| This documentation          | `pnpm verify:snippets` | Every sample compiles, and each answer behind a line is what the line gives                                                                                                | That the sentences around them are true |

`attack`, `fuzz` and `stress` are asked for Mint itself, and for code with the usual mistakes. For the first they have to find nothing, and for the second each of them.

## Sizes

Minified and with gzip: 4 KB for `mint` with every kind. It is not much less with one, because the counter, the letters and the answers are the same for all. `pnpm test:package` measures it, and fails when it grows.

## Databases

| Where                                 | What ran there                                                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| PostgreSQL 16, sorting as in English  | The columns, the keys, the order in nine languages, and `mint rename` with foreign keys, with lists and with a policy for rows |
| D1, in `workerd` on this computer     | The same, without lists                                                                                                        |
| SQLite, the one inside of Node        | `mint rename`                                                                                                                  |
| **D1 at Cloudflare**                  | **Nobody has tried**, and neither `wrangler d1 execute --file`                                                                 |
| PostgreSQL 19, the one of PGlite      | `mint rename` with a foreign key, once and by hand                                                                             |
| **Another PostgreSQL**                | **Nobody has tried**, such as Neon, Supabase or an older one                                                                   |
| Turso itself, and a SQLite on a phone | Nobody has tried                                                                                                               |

`drizzle-kit` 0.31 made the tables of a small app with every kind and found nothing to change the second time, on PostgreSQL 16 and on SQLite. The SQL of `mint rename` went through its `migrate`, too, with `pg`, `better-sqlite3` and `libsql`. That was done once, by hand, on 28 December 2026.

## Phones

React Native has another engine and no random numbers of its own, so this is what matters most. `examples/expo` asks its questions when it opens, and shows a line for each. A line that begins with `NO` is a failure.

| Device                | Date       | What it showed                                                                                                                                                                                       |
| --------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No phone, only Hermes | 2026-12-28 | Eleven of eleven `ok`, on Linux, in an old Hermes (0.12.0) and with the random numbers of Node. It says that the engine can do it, and nothing more                                                  |
| Android, an emulator  | 2026-12-29 | Eleven of eleven `ok`, on Android 9 for x86, in the Hermes of React Native 0.88 and with the random numbers of `expo-crypto`, as a release. The same app with a planted bug in the counter said `NO` |
| A real Android phone  |            | Nobody has tried                                                                                                                                                                                     |
| iOS, a simulator      |            | Nobody has tried. It needs a Mac                                                                                                                                                                     |
| **A real iPhone**     |            | **Nobody has tried, and 0.1.0 was published without it**                                                                                                                                             |

## What we know, and leave

- **Two machines have two clocks.** The order between them is as good as those are.
- **A process that starts again** knows nothing of the one before. When the clock went back in between, the first new IDs can be smaller than the last old ones.
- **An ID says when it was made.** That is what TypeID is.
- **A `foreign()` is only checked at its beginning,** because the service may change the rest.
- **The types are gone at runtime.** Whoever writes `as`, or takes an `any`, gets past them. [Two rules](./eslint.md) find most of these places.
- **A JSON Schema cannot refuse `-0`** for a `number()`. `parse` does.
