import type { Id } from "@priemskiyyy/mint";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { pgTable, text } from "drizzle-orm/pg-core";
import { ids } from "src/ids.fixture";
import { column, key } from "src/postgres";

const folders = pgTable("folders", {
  id: key(ids.folder),
  name: text().notNull(),
});

const files = pgTable("files", {
  id: key(ids.note, { as: "uuid" }),
  folder: column(ids.folder)
    .notNull()
    .references(() => folders.id),
  owner: column(ids.either("user", "customer")),
});

const invoices = pgTable("invoices", { id: key(ids.invoice) });
const customers = pgTable("customers", { id: key(ids.customer) });

const groups = pgTable("groups", {
  id: key(ids.folder),
  members: column(ids.user).array().notNull(),
  packed: column(ids.user, { as: "uuid" }).array(),
  bills: column(ids.invoice).array(),
});

const db = drizzle({ connection: "postgres://localhost" });
const [folder, user] = [ids.folder.create(), ids.user.create()];

// A question runs only when somebody waits for it.
export const questions = [
  db.insert(folders).values({ name: "Trips" }),
  db.insert(folders).values({ id: folder, name: "Trips" }),
  db.insert(files).values({ folder, owner: user }),
  db.insert(invoices).values({}),
  // @ts-expect-error a user is no folder
  db.insert(files).values({ folder: user }),
  // @ts-expect-error a folder is no owner
  db.insert(files).values({ folder, owner: folder }),
  // @ts-expect-error a text that nobody checked is no ID
  db.insert(files).values({ folder: "fol_1" }),
  // @ts-expect-error somebody else makes the ID of a customer, so it has to be there
  db.insert(customers).values({}),
  db.insert(groups).values({ members: [user], packed: [user], bills: null }),
  // @ts-expect-error a folder is no member
  db.insert(groups).values({ members: [folder] }),
  // @ts-expect-error also where they are UUIDs
  db.insert(groups).values({ members: [], packed: [folder] }),
  // @ts-expect-error a number that nobody checked is no ID
  db.insert(groups).values({ members: [], bills: [1] }),
];

declare const group: typeof groups.$inferSelect;

export const members: Id<"user">[] = group.members;

const row: typeof files.$inferSelect = {
  id: ids.note.create(),
  folder,
  owner: null,
};

export const good: [Id<"note">, Id<"folder">] = [row.id, row.folder];

// @ts-expect-error a column of another kind
export const wrong: Id<"folder"> = row.id;

eq(files.folder, folder);
eq(files.folder, folders.id);

// @ts-expect-error a question with an ID of another kind
eq(files.folder, user);

// @ts-expect-error or with a text that nobody checked
eq(files.folder, "fol_1");

// @ts-expect-error a customer has no UUID
column(ids.customer, { as: "uuid" });

// @ts-expect-error there is no such type
column(ids.folder, { as: "bytes" });

// @ts-expect-error a column is made of a kind
column("folder");
