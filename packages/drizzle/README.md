# @priemskiyyy/mint-drizzle

<!-- #region page -->

Columns of Drizzle that know which ID they hold, and primary keys that make their own. It belongs to [Mint](https://github.com/priemskiyyy/mint).

```ts
// src/ids.ts
import { foreign, mint, number } from "@priemskiyyy/mint";

export const ids = mint({
  kinds: {
    folder: "fol",
    file: "fil",
    user: "usr",
    team: "tm",
    customer: foreign("cus_"),
    invoice: number(),
  },
});
```

```ts
// src/schema.ts
import { column, key } from "@priemskiyyy/mint-drizzle/postgres";
import { pgTable, text } from "drizzle-orm/pg-core";
import { ids } from "src/ids";

export const folders = pgTable("folders", {
  id: key(ids.folder),
  name: text().notNull(),
});

export const files = pgTable("files", {
  id: key(ids.file),
  folder: column(ids.folder)
    .notNull()
    .references(() => folders.id),
  owner: column(ids.either("user", "team"), { name: "owned_by" }).notNull(),
});
```

`/sqlite` has the same two for SQLite, D1, Turso and a phone.

```ts
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Id } from "@priemskiyyy/mint";
import { files, folders } from "src/schema";

const db = drizzle(process.env["DATABASE_URL"] ?? "");

export const createFile = async (name: string, owner: Id<"user">) => {
  // No ID in the insert. The key makes one.
  const [folder] = await db.insert(folders).values({ name }).returning();

  if (folder === undefined) {
    return [];
  }

  await db.insert(files).values({ folder: folder.id, owner });

  return db.select().from(files).where(eq(files.folder, folder.id));
};
```

`eq(files.folder, owner)` does not compile, and neither does an insert with the ID of another kind. Drizzle has no question for that at runtime, because the type is only for the compiler.

## Which type a column has

| Kind             | Postgres           | SQLite    | A `key` without an ID in the insert                    |
| ---------------- | ------------------ | --------- | ------------------------------------------------------ |
| `"fol"`, `hex()` | `text`             | `text`    | Mint makes one                                         |
| `uuid()`         | `uuid`             | `text`    | Mint makes one                                         |
| `number()`       | `bigint`, identity | `integer` | the database counts, and never gives a number twice    |
| `foreign()`      | `text`             | `text`    | does not compile, because somebody else makes that one |

- **They sort by when they were made.** So the newest folders are `orderBy(desc(folders.id))`, and you need no `created_at` for it. A Postgres that sorts as in Czech, Danish, Norwegian or [some other languages](https://github.com/priemskiyyy/mint/blob/main/docs/kinds.md#they-sort) needs `COLLATE "C"` on the column.
- `ids.folder.since(monday)` is the first ID of a moment: `gte(folders.id, ids.folder.since(monday))`.

## 16 bytes and not 30

```ts
import { key } from "@priemskiyyy/mint-drizzle/postgres";
import { pgTable } from "drizzle-orm/pg-core";
import { ids } from "src/ids";

export const events = pgTable("events", {
  id: key(ids.file, { as: "uuid" }),
});
```

`as: "uuid"` keeps the UUID of an ID in a `uuid` column, and gives the ID when you read it. In `psql` you see the UUID, and `mint explain` says which ID it is. A foreign key has to have the same type, so choose it on both sides.

Drizzle turns the ID into the UUID wherever it knows the column: `eq`, `inArray`, an insert. It does not in `` sql`…` `` or behind `sql.placeholder("id")`. Give those `ids.file.uuid(id)`.

A row with a UUID that is not of version 7, such as one of `gen_random_uuid()`, cannot be such an ID. Reading it throws, and says so.

## A renamed kind

`was` reads the old spelling where an ID comes in. A column does not turn it into the new one, because `eq` would look for the new one and miss the old rows. Move the rows first: `mint rename` prints the SQL.

The oldest Drizzle that is tested is 0.44.0, and the newest are 0.45.4 and 1.0.0-rc.6, with PostgreSQL 16 and D1.

<!-- #endregion page -->

**Not published yet.**

## License

MIT
