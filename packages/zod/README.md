# @priemskiyyy/mint-zod

<!-- #region page -->

An ID as a schema of Zod 4. It belongs to [Mint](https://github.com/priemskiyyy/mint).

Whatever takes a [Standard Schema](https://standardschema.dev) takes a kind as it is, and does not need this package. It is for a `z.object`, and for tools that want Zod itself.

```ts
import { mint, number } from "@priemskiyyy/mint";
import { zod } from "@priemskiyyy/mint-zod";
import { z } from "zod";

export const ids = mint({
  kinds: {
    folder: "fol",
    user: { prefix: "mbr", was: ["usr"] },
    invoice: number(),
  },
});

export const File = z.object({
  folder: zod(ids.folder),
  owner: zod(ids.either("user", "folder")),
  invoice: zod(ids.invoice).optional(),
});

export type File = z.infer<typeof File>; // { folder: Id<"folder">, … }

const file = File.parse({
  folder: "fol_01h2xcejqtf2nbrexx3vqjhp41",
  owner: "usr_01h2xcejqtf2nbrexx3vqjhp41",
  invoice: "42",
});

file.owner; // "mbr_01h2xcejqtf2nbrexx3vqjhp41"
file.invoice; // 42

const { error } = File.safeParse({ ...file, folder: file.owner });

error?.issues.map(({ message }) => message); // ["This is an ID of something else, and not of folder"]
```

- An old spelling is read, and the new one comes out.
- `zod(ids.invoice)` takes the number and the text of it, because an address only has text. The number comes out.
- `z.record(zod(ids.user), z.string())` checks the keys, and turns an old one into the new one. Do not do that with a `number()`: Zod reads the key `"042"` as 42 before anybody is asked.
- `z.toJSONSchema(File)` has the pattern of every ID as it is spelled today. `{ io: "input" }` has the old spellings, too, and the text of a `number()`.
- A message says what is wrong, and never repeats what was sent.

The oldest Zod that is tested is 4.1.0, and the newest 4.6.7. Zod Mini is not tested.

<!-- #endregion page -->

**Not published yet.**

## License

MIT
