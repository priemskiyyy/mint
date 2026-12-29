---
title: Getting started
description: "Declare your kinds in one file, read what comes from outside, and let the compiler see the rest."
---

# Getting started

Once it is published:

```sh
pnpm add @priemskiyyy/mint
```

It is ESM, for Node 22.18 or newer, Bun, browsers, React Native and Workers. TypeScript 6 and 7 are checked. It depends on nothing.

**An ID says when it was made,** and whoever has it can read that. It is no secret and no key. [When you do not want that](./index.md#when-you-do-not).

## One file with your kinds

```ts
// src/ids.ts
import { mint } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    user: "usr",
    folder: "fol",
    invoice: "inv",
  },
});
```

The name on the left is for your code, and the prefix on the right is what everybody sees. A prefix has 1 to 63 letters from `a` to `z`, with `_` only between them.

**There is one `mint` in an app.** All kinds take their turn at one clock, so their UUIDs only grow, and `ids.which` knows all of them.

A prefix that is wrong, or that two kinds share, does not compile. The message says what to do:

```ts expect-error=TS2322
import { mint } from "@priemskiyyy/mint";

mint({ kinds: { folder: "Fol" } }); // "Fol" is no prefix. Write letters from a to z
```

## In a function

```ts
// src/share.ts
import type { Id } from "@priemskiyyy/mint";

export const share = (input: { folder: Id<"folder">; user: Id<"user"> }) =>
  input;
```

`Id<"folder">` is a string with a name. Whatever takes a string takes it, and no string goes in where it is wanted. There is no import of `ids` in there, so a package with types needs nothing else.

For a kind that is a [number](./kinds.md#number), `IdOf<typeof ids.invoice>` knows that by itself.

## From outside

A body, an address, a row that somebody else wrote and the storage of a browser are outside. Ask there, once:

```ts
import { ids } from "src/ids";

const read = (body: { folder: unknown }) => {
  const folder = ids.folder.parse(body.folder);

  if (folder.status === "invalid") {
    return `This is no folder: ${folder.because}`;
  }

  return folder.id;
};

read({ folder: "fol_01h2xcejqtf2nbrexx3vqjhp41" }); // "fol_01h2xcejqtf2nbrexx3vqjhp41"
read({ folder: "usr_01h2xcejqtf2nbrexx3vqjhp41" }); // "This is no folder: another kind"
read({ folder: "fol_01h2x" }); // "This is no folder: broken"
read({ folder: 3 }); // "This is no folder: not a string"
```

| `because`        | What it means                                                                     |
| ---------------- | --------------------------------------------------------------------------------- |
| `"another kind"` | It does not begin with the prefix of this kind. Often two of them are swapped     |
| `"broken"`       | The prefix is right, and the rest is not. Often it was cut off, or is in capitals |
| `"not a string"` | It is not even a text                                                             |
| `"not a number"` | The same, for a `number()`                                                        |

**`JSON.parse` gives an `any`, and an `any` is an ID for the compiler.** So `JSON.parse(text).folder` goes in everywhere, and nobody has looked at it. Give it to `parse` first. [A rule for ESLint](./eslint.md) finds the places where somebody forgot.

`is` is for an `if`. It changes nothing, so an old spelling is none:

```ts
import { ids } from "src/ids";

const value: unknown = "fol_01h2xcejqtf2nbrexx3vqjhp41";

if (ids.folder.is(value)) {
  ids.folder.at(value); // here it is an Id<"folder">
}
```

## On a phone

React Native has no random numbers of its own. Give Mint those of `expo-crypto`:

```ts
import { mint } from "@priemskiyyy/mint";
import * as Crypto from "expo-crypto";

export const ids = mint({
  kinds: { folder: "fol" },
  random: Crypto.getRandomValues,
});
```

Without it the first `create()` throws and says so. Reading works, so an app that only shows IDs needs nothing.

## In a component

An ID that belongs to a form is made once: `const [id] = useState(ids.folder.create)`. Do not show such an ID in HTML that a server renders, because the browser makes another one.

## The types

| Type                       | What it is                                                                      |
| -------------------------- | ------------------------------------------------------------------------------- |
| `Id<"folder">`             | The ID of a folder, as text                                                     |
| `IdOf<typeof ids.invoice>` | The ID of this kind, whatever it is                                             |
| `KindName<typeof ids>`     | The names of all your kinds                                                     |
| `Parsed<Id<"folder">>`     | What `parse` gives: `{ status: "ok", id }` or `{ status: "invalid", because }`  |
| `Kind<"folder">`           | What every kind can do, for a function that takes any of them                   |
| `MintError`                | A mistake of the programmer, with a `code`. [All of them](./troubleshooting.md) |
