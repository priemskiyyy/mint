# Changelog

## @priemskiyyy/mint 0.1.0 - 2026-12-29

The first version.

- `mint({ kinds })` gives every kind of an app its own type, maker, check and schema. A kind is a TypeID, `hex()`, `uuid()`, `foreign()` or `number()`.
- `ids.which(value)` finds the kind of an ID, and `ids.either("user", "team")` checks for one of a few.
- `was` reads the old spellings of a renamed kind and answers with the new one.
- Every kind is a Standard Schema and has a JSON Schema that says the same as the code.
- A wrong prefix, two kinds that nobody could tell apart, and a kind called `which` or `either` do not compile, and the message says what to do.
- `/testing` has `createTestMint`, `attack`, `listWrong`, `fuzz` and `stress`.
- `/tools` has `inspect`, `remint` and `listPatterns`, for whoever builds on Mint.

## @priemskiyyy/mint-hono 0.1.0 - 2026-12-29

The first version.

- `param`, `query` and `header` check an ID and give it with its type. A wrong one is a 404 in the address and a 400 everywhere else.
- `query.optional` and `header.optional`, many IDs at once, and `hono({ notFound, badRequest })` for your own words.

## @priemskiyyy/mint-effect 0.1.0 - 2026-12-29

The first version.

- `effect(ids)` gives every kind a `schema`, and `parse`, `from` and `create` as effects. `InvalidId` is the error, and `Ids` the service, with `Ids.layer` and `Ids.test()`.

## @priemskiyyy/mint-zod 0.1.0 - 2026-12-29

The first version.

- `zod(ids.folder)` is a schema of Zod 4 that says the same as the kind, with its pattern in JSON Schema.

## @priemskiyyy/mint-drizzle 0.1.0 - 2026-12-29

The first version.

- `column` and `key` for PostgreSQL and SQLite. A key makes its own ID, and the ID of another kind does not compile.
- `{ as: "uuid" }` keeps an ID in 16 bytes, and `.array()` is a list of them.
- `/tools` has `listColumns`, which finds every column with IDs in your tables.

## @priemskiyyy/mint-cli 0.1.0 - 2026-12-29

The first version.

- `mint explain` says what an ID is, and `mint scan` finds the IDs with a prefix in a log.
- `mint check` compares your kinds with `mint.lock.json`, and stops when a prefix is gone that rows still have.
- `mint rename` prints the SQL that moves rows to another prefix or form, with their foreign keys, for PostgreSQL, SQLite and D1.
- `mint attack` runs the attacks of a file, `mint stress` makes many IDs in several processes, and `mint create` makes some for you.

## @priemskiyyy/mint-eslint 0.1.0 - 2026-12-29

The first version.

- `mint/no-plain-id` finds `id: string` and `folderId: string` in a parameter, a type or a class.
- `mint/no-random-uuid` finds `crypto.randomUUID()`.
- `mint/no-unchecked-id` finds the place where an `any` or an `as` becomes an ID that nobody checked.
