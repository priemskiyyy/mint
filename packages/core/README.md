# @priemskiyyy/mint

**IDs that cannot be mixed up.** One declaration gives each kind of ID its type, its maker and its check. It depends on nothing.

> This is the first version. It answers the same on an iPhone and on an Android phone. [What was checked](https://github.com/priemskiyyy/mint/blob/main/docs/verification.md).

```ts
import { foreign, hex, mint, number, uuid } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    user: "usr", // usr_01h2xcejqtf2nbrexx3vqjhp41
    note: hex("note"), // note_ and 32 hex signs, for a table that has them already
    device: uuid(), // a bare UUID
    customer: foreign("cus_"), // somebody else makes these
    invoice: number(), // the database counts these
  },
});

const ada: Id<"user"> = ids.user.create();
const known = ids.user.parse("usr_01h2xcejqtf2nbrexx3vqjhp41");

ids.user.is(ada); // true
known; // { status: "ok", id: "usr_01h2xcejqtf2nbrexx3vqjhp41" }
ids.user.parse("usr_1"); // { status: "invalid", because: "broken" }
ids.which("cus_Nf12"); // { status: "ok", kind: "customer", id: "cus_Nf12" }
```

| What               | Gives                                                                           |
| ------------------ | ------------------------------------------------------------------------------- |
| `create()`         | a new ID. It sorts after every earlier one of its kind                          |
| `parse(value)`     | `{ status: "ok", id }`, or `{ status: "invalid", because }`                     |
| `is(value)`        | whether this is one, for an `if`                                                |
| `at(id)`           | when it was made                                                                |
| `since(moment)`    | the first ID of a moment, for `id >= since(monday)`                             |
| `uuid(id)`         | the UUID inside, and `from(uuid)` is the way back                               |
| `keys(record)`     | the keys of a record as IDs, because `Object.keys` gives strings                |
| `ids.which(value)` | the kind of an ID that may be any                                               |
| `ids.either(…)`    | a check and a schema for one of a few kinds, such as an owner: a user or a team |

What a kind cannot do is not there: a `foreign()` has no `create`, and a `number()` no `at`.

- **Look:** a [TypeID](https://github.com/jetify-com/typeid), which is a UUID of version 7 in 26 signs, with a prefix.
- **An ID is not a secret.** Whoever has one can read when it was made.
- **React Native** has no random of its own. Give it one: `mint({ kinds, random: Crypto.getRandomValues })` with `expo-crypto`. Without, the first `create()` throws and says so.
- Every kind is a [Standard Schema](https://standardschema.dev), and has a JSON Schema that says the same as `parse`.

`/testing` has `createTestMint` for IDs that are the same on every run, and `attack`, `fuzz` and `stress` for your own code. `/tools` has `inspect`, `remint` and `listPatterns`, for whoever builds on Mint.

[Documentation](https://github.com/priemskiyyy/mint#documentation)
