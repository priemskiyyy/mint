import type { Id } from "@priemskiyyy/mint";
import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ids } from "src/ids.fixture";
import { column, key } from "src/sqlite";

const folders = sqliteTable("folders", {
  id: key(ids.folder),
  name: text().notNull(),
});

const files = sqliteTable("files", {
  id: key(ids.note),
  folder: column(ids.folder)
    .notNull()
    .references(() => folders.id),
  owner: column(ids.either("user", "customer")),
});

const invoices = sqliteTable("invoices", { id: key(ids.invoice) });
const customers = sqliteTable("customers", { id: key(ids.customer) });

const [folder, user] = [ids.folder.create(), ids.user.create()];

// A question runs only when somebody waits for it.
export const ask = (db: DrizzleD1Database) => [
  db.insert(folders).values({ name: "Trips" }),
  db.insert(files).values({ folder, owner: user }),
  db.insert(invoices).values({}),
  // @ts-expect-error a user is no folder
  db.insert(files).values({ folder: user }),
  // @ts-expect-error a text that nobody checked is no ID
  db.insert(files).values({ folder: "fol_1" }),
  // @ts-expect-error somebody else makes the ID of a customer, so it has to be there
  db.insert(customers).values({}),
];

const row: typeof files.$inferSelect = {
  id: ids.note.create(),
  folder,
  owner: null,
};

// @ts-expect-error a column of another kind
export const wrong: Id<"folder"> = row.id;

// @ts-expect-error a question with an ID of another kind
eq(files.folder, user);

// @ts-expect-error SQLite has no type for a UUID
column(ids.folder, { as: "uuid" });

// @ts-expect-error a column is made of a kind
column("folder");
