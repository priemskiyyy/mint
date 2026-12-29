import { sql } from "drizzle-orm";
import { mysqlTable } from "drizzle-orm/mysql-core";
import { pgSchema, pgTable, pgView, text } from "drizzle-orm/pg-core";
import { sqliteTable } from "drizzle-orm/sqlite-core";
import { ids } from "src/ids.fixture";
import * as postgres from "src/postgres";
import * as sqlite from "src/sqlite";
import { listColumns } from "src/tools";
import type { Held } from "src/types/internal/Held";
import { hold } from "src/utils/internal/hold";
import { readHeld } from "src/utils/internal/readHeld";
import { expect, test } from "vitest";

const users = pgTable("users", { id: postgres.key(ids.user), name: text() });

const folders = pgSchema("app").table("folders", {
  id: postgres.key(ids.folder, { as: "uuid" }),
  owner: postgres
    .column(ids.user, { name: "owned by" })
    .notNull()
    .references(() => users.id),
  device: postgres.column(ids.device),
  invoice: postgres.column(ids.invoice).unique(),
});

const groups = pgTable("groups", {
  members: postgres.column(ids.user).array().notNull(),
  packed: postgres.column(ids.user, { as: "uuid" }).array(),
  names: text().array(),
});

test("every column that holds ids is listed, with its place and its kind", () => {
  const schema = {
    users,
    // Exported twice, and still one table.
    people: users,
    folders,
    groups,
    // A view, a table of a database that Mint does not know, and what is no table at all.
    houses: mysqlTable("houses", {}),
    named: pgView("named", {}).as(sql`select 1`),
    limit: 3,
    nothing: null,
  };

  const app = { database: "postgres", schema: "app", table: "folders" };

  const list = {
    ...{ database: "postgres", schema: undefined, table: "groups" },
    ...{ isKey: false, depth: 1, kind: ids.user },
  };

  expect(listColumns(schema)).toEqual([
    {
      database: "postgres",
      schema: undefined,
      table: "users",
      column: "id",
      isKey: true,
      depth: 0,
      as: "text",
      kind: ids.user,
    },
    {
      ...app,
      column: "id",
      isKey: true,
      depth: 0,
      as: "uuid",
      kind: ids.folder,
    },
    {
      ...app,
      column: "owned by",
      isKey: false,
      depth: 0,
      as: "text",
      kind: ids.user,
    },
    {
      ...app,
      column: "device",
      isKey: false,
      depth: 0,
      as: "uuid",
      kind: ids.device,
    },
    {
      ...app,
      column: "invoice",
      isKey: false,
      depth: 0,
      as: "count",
      kind: ids.invoice,
    },
    { ...list, column: "members", as: "text" },
    { ...list, column: "packed", as: "uuid" },
  ]);
});

test("a key that the database counts is listed, too", () => {
  const invoices = pgTable("invoices", { id: postgres.key(ids.invoice) });

  expect(listColumns({ invoices })).toMatchObject([
    { column: "id", isKey: true, depth: 0, as: "count" },
  ]);
});

test("the tables of SQLite are listed the same way", () => {
  const owner = ids.either("user", "customer");

  const files = sqliteTable("files", {
    id: sqlite.key(ids.invoice),
    note: sqlite.key(ids.note),
    owner: sqlite.column(owner),
    count: sqlite.column(ids.invoice),
  });

  const place = { database: "sqlite", schema: undefined, table: "files" };

  expect(listColumns({ files })).toEqual([
    {
      ...place,
      column: "id",
      isKey: true,
      depth: 0,
      as: "count",
      kind: ids.invoice,
    },
    {
      ...place,
      column: "note",
      isKey: true,
      depth: 0,
      as: "text",
      kind: ids.note,
    },
    {
      ...place,
      column: "owner",
      isKey: false,
      depth: 0,
      as: "text",
      kind: owner,
    },
    {
      ...place,
      column: "count",
      isKey: false,
      depth: 0,
      as: "count",
      kind: ids.invoice,
    },
  ]);
});

test("both ways of Drizzle to make a list are known, and any other builder stays as it was", () => {
  const held = { kind: ids.user, as: "text" } satisfies Held;
  const one = hold({ config: {} }, held);

  expect(readHeld(one)).toEqual({ ...held, depth: 0 });
  expect(readHeld({ ...one, dimensions: 2 })).toEqual({ ...held, depth: 2 });
  expect(readHeld({ baseColumn: { baseColumn: one } })).toEqual({
    ...held,
    depth: 2,
  });
  expect(readHeld(hold({}, held))).toBeUndefined();
});
