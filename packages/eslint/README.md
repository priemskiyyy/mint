# @priemskiyyy/mint-eslint

<!-- #region page -->

Three rules for what the types cannot see: an ID that is only a string, one that comes from nowhere, and one that nobody checked. They belong to [Mint](https://github.com/priemskiyyy/mint).

```ts
// eslint.config.ts
import { recommended } from "@priemskiyyy/mint-eslint";
import { defineConfig } from "eslint/config";
import { configs } from "typescript-eslint";

export default defineConfig(
  configs.recommended,
  { languageOptions: { parserOptions: { projectService: true } } },
  recommended,
);
```

`mint/no-unchecked-id` asks the types of your project, and that is what `projectService` is for. The other two work without it: take `plugin` and choose your own rules.

## Rules

### `mint/no-plain-id`

A string takes the ID of anything. This finds one in a parameter, in a type, in a tuple and in a class, when its name is `id`, `folderId`, `folder_id` or more than one of them. `folderId = ""` is one, too. A `number` is not better.

```ts
type File = {
  id: string; // wrong
  folder: { id: string }; // wrong
};

const open = (folderId: string) => {}; // wrong
```

```ts
import type { Id } from "@priemskiyyy/mint";

type File = {
  id: Id<"file">;
  folder: { id: Id<"folder"> };
};

const open = (folder: Id<"folder">) => {};
```

What nobody checked yet is `unknown`, or a `text`. An ID that is not yours has its name in `ignore`:

```ts
// eslint.config.ts
import { defineConfig } from "eslint/config";

export default defineConfig({
  rules: { "mint/no-plain-id": ["error", { ignore: ["traceId"] }] },
});
```

### `mint/no-random-uuid`

Nobody can see what a random UUID is the ID of, and a database cannot sort it by time.

```ts
const folder = { id: crypto.randomUUID(), name: "Taxes" }; // wrong
```

```ts
import { mint } from "@priemskiyyy/mint";

const ids = mint({ kinds: { folder: "fol" } });

const folder = { id: ids.folder.create(), name: "Taxes" };
```

It finds every `randomUUID` of an object and of an import, so also the ones of `node:crypto` and `expo-crypto`.

### `mint/no-unchecked-id`

`JSON.parse` and `response.json()` give an `any`, and that fits everywhere. So does whatever stands before an `as`. This finds the place where one of them becomes an ID. It compares the two types place by place, so it also finds the one ID in a row that nobody checked, beside others that somebody did.

```ts
import type { Id } from "@priemskiyyy/mint";

type Folder = { id: Id<"folder">; name: string };

const open = (folder: Id<"folder">) => {};

const saved = '{ "id": "fol_1" }';
const data = JSON.parse(saved);

open(data.id); // wrong
open(saved as Id<"folder">); // wrong

const folder: Folder = data; // wrong

const row = { id: data.id, name: "Taxes" };
const same = row as Folder; // wrong
```

```ts
import { mint } from "@priemskiyyy/mint";
import type { Id } from "@priemskiyyy/mint";

const ids = mint({ kinds: { folder: "fol" } });

const open = (folder: Id<"folder">) => {};

const saved = '{ "id": "fol_1" }';
const data = JSON.parse(saved);

const folder = ids.folder.parse(data.id);

if (folder.status === "ok") {
  open(folder.id);
}
```

- `if (ids.folder.is(data.id))` says nothing about the next `data.id`, because TypeScript forgets it for a part of an `any`. Give it a name first: `const { id } = data`.
- A function that is handed over says itself what it gets, and an `any` lets it say everything. So `JSON.parse(text).map((folder: Folder) => folder.id)` is wrong, and so is `response.json().then((folder: Folder) => …)`. It says nothing where every function is taken, as by the `(...all: any[]) => void` of an event.
- `no-unsafe-argument`, `no-unsafe-assignment` and `no-unsafe-return` of typescript-eslint find each `any` that goes anywhere. With them this rule is still the one for an `as`.

The oldest ESLint that is tested is 9.39.5, and the newest 10.17.0.

<!-- #endregion page -->

**Not published yet.**

## License

MIT
