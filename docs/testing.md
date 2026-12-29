---
title: Testing
description: "IDs that are the same on every run, and attack, fuzz and stress for your own code, by plan and by chance."
---

# Testing

`@priemskiyyy/mint/testing` is for tests, and nothing of it gets into your app.

## IDs that do not change

```ts
import { createTestMint } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";

const test = createTestMint(ids);

test.user.make(1); // "usr_01mbzqgfg0e008000000000001"
test.user.make(2); // "usr_01mbzqgfg0e008000000000002"
test.user.create(); // "usr_01mbzqgfg0e1kr1zbkxtcdnk2e"
```

`make(1)` is always the same one, on every machine, so it goes into a fixture and into a snapshot. `create()` gives a new one each time, and the same row of them in every run. All of them are real IDs of your kinds: `parse` takes them, and the types fit.

They are made on 10 January 2027 at noon. Another moment is `createTestMint(ids, { now: "2027-02-01T09:00:00Z" })`, and a clock that you move is `{ now: () => time }`.

```ts
// src/ids.ts
import { mint } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: { user: "usr", folder: "fol" },
});
```

**Your app has one mint, and a test does not change that.** Code that calls `ids.user.create()` itself makes a new one. When a test has to know it before, let the code take a function: `createFolder({ createId = ids.folder.create })`. In Effect that is [a service](./effect.md).

## Your own code, attacked

`attack` sends what really arrives where an ID belongs, and says what your code took. It does not have to use Mint.

```ts
// src/isFolder.test.ts
import { attack } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";
import { expect, test } from "vitest";

const isFolder = (value: unknown) => /^fol_[0-9a-z]{26}$/.test(`${value}`);

test("a regular expression that looks right", async () => {
  const problems = await attack({ ids, kind: "folder", takes: isFolder });

  expect(problems).toContain("it takes a list with an id in it");
});

test("the check of Mint", async () => {
  expect(await attack({ ids, kind: "folder", takes: ids.folder.is })).toEqual(
    [],
  );
});
```

It sends the ID of every other kind, one in capitals, one that is cut off, one with a blank or a line break behind it, one with a letter of another alphabet, the UUID in place of the ID, a list and an object with an ID in it, `null`, `undefined` and a few more. And one that is right, because whoever refuses everything would pass all the others.

### A route

An address has only text, so say `onlyText`. Say it for what goes through `JSON.stringify`, too, because that makes a right text of a `String` object.

```ts
// src/app.ts
import { param } from "@priemskiyyy/mint-hono";
import { Hono } from "hono";
import { ids } from "src/ids";

export const app = new Hono().get(
  "/folders/:folder",
  param("folder", ids.folder),
  (context) => context.json(context.req.valid("param")),
);
```

```ts
// src/app.test.ts
import { attack } from "@priemskiyyy/mint/testing";
import { app } from "src/app";
import { ids } from "src/ids";
import { expect, test } from "vitest";

test("no wrong ID gets through", async () => {
  const problems = await attack({
    ids,
    kind: "folder",
    onlyText: true,
    takes: async (folder) => {
      const { status } = await app.request(
        `/folders/${encodeURIComponent(`${folder}`)}`,
      );

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

### One test for each

`listWrong` gives the same values as a list, for `test.each`:

```ts
// src/listWrong.test.ts
import { listWrong } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";
import { expect, test } from "vitest";

test.each(listWrong({ ids, kind: "folder" }))("refuses $what", ({ value }) => {
  expect(ids.folder.is(value)).toBe(false);
});
```

## The mistakes that nobody thought of

`fuzz` changes good IDs in random places, and says where your code and Mint do not agree, with the shortest text for each:

```ts
// src/fuzz.test.ts
import { fuzz } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";
import { expect, test } from "vitest";

test("a regular expression that forgets four letters", async () => {
  const problems = await fuzz({
    ids,
    kind: "folder",
    takes: (value) => /^fol_[0-9a-z]{26}$/.test(`${value}`),
  });

  expect(problems[0]).toMatch(/^it takes an id with another letter in it: /);
});
```

The same `seed` finds the same ones again. `runs` is 1000 when it is left out.

## A new platform

`stress` makes 100,000 IDs with the real clock and the real random numbers of the machine that it runs on, and looks whether they grow, come back whole and are random:

```ts
import { stress } from "@priemskiyyy/mint/testing";
import { ids } from "src/ids";

await stress({ ids }); // []
```

Use it for a phone, for a Worker, and for a `random` or a `now` of your own. Several processes at once are [`mint stress`](./command-line.md).
