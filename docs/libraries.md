---
title: Inside a library
description: "What a library shows of its IDs, and how it bundles Mint, so that whoever installs it needs none."
---

# Inside a library

A library that makes IDs for itself, such as for a job or a delivery, does not need another dependency for it. It bundles Mint when it is built. That costs about 4 KB, minified and with gzip.

## An ID that comes from the app

Take a `string`, or a function that gives one. `ids.folder.create` of the app fits as it is:

```ts
// src/createQueue.ts
import { ids } from "src/ids";

type Options = { createId?: () => string };

export const createQueue = ({ createId = ids.job.create }: Options = {}) => ({
  add: () => ({ id: createId() }),
});
```

```ts
// src/ids.ts
import { mint } from "@priemskiyyy/mint";

/** The kinds of the library, and nobody outside sees them. */
export const ids = mint({ kinds: { job: "job" } });
```

## An ID that the library makes

Inside, `Id<"job">` is as strict as everywhere. **Outside, it belongs to the copy in your library.** An app that has Mint itself has another `Id`, and an `Id<"job">` of one is none of the other. That is what you want when each has a kind of its own called `job`.

So export it under a name of your own, and take `unknown` or your own `JobId` where it comes back:

```ts
import type { Id } from "@priemskiyyy/mint";

export type JobId = Id<"job">;
```

**A library whose whole point is the IDs of the app**, as the borders of Mint, is the other case. It has `@priemskiyyy/mint` as a peer dependency and does not bundle it.

## How it is set up

Mint is a `devDependency`, and nothing else:

```sh
pnpm add -D @priemskiyyy/mint
```

tsdown bundles whatever is no `dependency` and no `peerDependency`, the types too. Three settings make it better. One fails the build when any other package gets in. One takes the license of Mint along, because MIT asks for it in every copy. The last one gives the files short names, where `unbundle: true` keeps one file for each module:

```ts
// tsdown.config.ts
export default {
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  unbundle: true,
  // Any other package that gets in would be a mistake, and fails the build.
  deps: { onlyBundle: ["@priemskiyyy/mint"] },
  // Its license has to go along with every copy.
  copy: [{ from: "node_modules/@priemskiyyy/mint/LICENSE", to: "dist/mint" }],
  outputOptions: {
    // Without this it would lie in `dist/node_modules/.pnpm/@priemskiyyy_mint@0.1.0/node_modules/…`.
    entryFileNames: ({ name }: { name: string }) =>
      `${name.replace(/^node_modules\/.*\/mint\/dist\//, "mint/")}.js`,
  },
};
```

[The whole file](https://github.com/priemskiyyy/mint/blob/main/tests/bundled/tsdown.config.ts) is in the tests. A small library is built with it, packed, and installed where there is no Mint. Then an app compiles against it and runs.

**Look into your package once:** `npm pack`, and no file in it may import `@priemskiyyy/mint`, neither the code nor a `.d.ts`.

## On a phone

A library for React Native cannot make an ID by itself, because the platform has no random numbers. Take `random` as an option and hand it on, or take a function that makes the ID. Never fall back to `Math.random`.
