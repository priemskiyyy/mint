# @priemskiyyy/mint-effect

<!-- #region page -->

IDs in Effect 4: a schema for each kind, a wrong ID as an error with a tag, and a service that makes them, so that a test knows them before. It belongs to [Mint](https://github.com/priemskiyyy/mint).

```ts
// src/ids.ts
import { mint } from "@priemskiyyy/mint";
import { effect } from "@priemskiyyy/mint-effect";

export const ids = mint({
  kinds: { folder: "fol", user: { prefix: "mbr", was: ["usr"] } },
});

export const { folder, user, either, Ids } = effect(ids);
```

```ts
// src/createFolder.ts
import { Effect } from "effect";
import { folder, user } from "src/ids";

export const createFolder = (body: { owner: unknown }) =>
  Effect.gen(function* () {
    const id = yield* folder.create; // Id<"folder">
    const owner = yield* user.parse(body.owner); // Id<"user">, or it fails

    return { id, owner };
  });
```

| What                | Gives                                                             |
| ------------------- | ----------------------------------------------------------------- |
| `folder.create`     | an `Id<"folder">`. It needs the service `Ids`, and has no `()`    |
| `folder.parse(…)`   | the ID, or the error `InvalidId` with `kind` and `because`        |
| `folder.from(uuid)` | the ID of a UUID, or `InvalidId`                                  |
| `folder.schema`     | a `Schema`. It decodes every old spelling and encodes the new one |
| `either(…).schema`  | the same for one of a few, such as an owner. It has `parse`, too  |

`is`, `at`, `uuid` and `since` are there as in the core, because they neither fail nor need anything.

## A wrong ID

```ts
import { Effect } from "effect";
import { createFolder } from "src/createFolder";
import { Ids } from "src/ids";

const answer = createFolder({ owner: "fol_01h2xcejqtf2nbrexx3vqjhp41" }).pipe(
  Effect.catchTag("InvalidId", ({ kind, because }) =>
    Effect.succeed(`${kind}: ${because}`),
  ),
  Effect.provide(Ids.layer),
);

Effect.runSync(answer); // "user: another kind"
```

`InvalidId` is a `Schema.TaggedError`, so an `HttpApi` can have it as an error of an endpoint, and answers with 400. It does not hold the value that was sent, because that ends in a log.

## In a schema

```ts
import { schema } from "@priemskiyyy/mint-effect";
import { Schema } from "effect";
import { either, folder, ids } from "src/ids";

export const File = Schema.Struct({
  folder: folder.schema,
  owner: either("user", "folder").schema,
  by: schema(ids.user), // the same, without `effect(ids)`
});

export type File = typeof File.Type; // { folder: Id<"folder">, … }

Schema.decodeUnknownSync(folder.schema)("fol_01h2xcejqtf2nbrexx3vqjhp41"); // "fol_01h2xcejqtf2nbrexx3vqjhp41"
```

The JSON Schema is the one of the kind, with its pattern. A property test gets good IDs out of it.

`Schema.Record(user.schema, …)` takes the schema of one kind for its keys, and turns an old key into the new one. A key that is something else is left out, as in every record of Effect, unless you decode with `onExcessProperty: "error"`. An `either` cannot be a key, because Effect would keep the old spelling.

## A test

```ts
import { Effect } from "effect";
import { createFolder } from "src/createFolder";
import { folder, Ids } from "src/ids";

const program = createFolder({ owner: "usr_01h2xcejqtf2nbrexx3vqjhp41" });
const run = () =>
  Effect.runSync(Effect.provide(program, Ids.test({ seed: 1 })));

// The same IDs on every run, all made on 10 January 2027 at noon.
const { id, owner } = run();

run().id === id; // true
folder.at(id); // 2027-01-10T12:00:00.000Z
owner; // "mbr_01h2xcejqtf2nbrexx3vqjhp41"
```

`Ids.test({ now: "2027-02-01T09:00:00Z" })` begins at another time. Under a `TestClock`, the time in an ID is the time of that clock, and `TestClock.adjust` moves it.

`Ids.layer` gives the IDs of your own mint, so they stay in one order with those that you or Drizzle make without Effect. The random is `crypto.getRandomValues`, and not `Random` of Effect: that one is `Math.random` unless somebody changes it, and an ID needs better.

Two mints in one app are two services, so one layer never answers for the other. The compiler says so when the kinds have other names. When only a prefix differs, Effect says it at the start: `Service not found`. A kind cannot be called `Ids`.

The oldest Effect that is tested is 4.2.0, and the newest 4.2.2.

<!-- #endregion page -->

**Not published yet.**

## License

MIT
